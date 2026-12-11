import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAuth } from "@shared/contexts/AuthContext";
import { supabase } from "@shared/integrations/supabase/client";
import { isRateLimitedError, pickRateLimitCheer } from "@shared/lib/rateLimitCheer";
import { getAuthErrorMessage } from "@shared/lib/authErrors";
import { submitPPLForm } from "@shared/lib/pplForm";
import { COUNTRIES } from "@shared/data/countries";
import { arrival } from "@/lib/attribution";
import { trackEvent } from "@/lib/analytics";
import { EASE } from "@/lib/motion";
import Thread from "@/components/redesign/meditation/Thread";
import CareLabel from "./CareLabel";
import ShareButtons from "./ShareButtons";
import { useCloset } from "./closet";
import Tape from "./Tape";
import { CAMPAIGN, MOST, ROLES, START, STOPS, type Role } from "./config";
import { useFashionCopy } from "./copy";
import { ROW_KEY, TOTALS_KEY } from "./data";
import { drawLabel, saveLabel } from "./label";

type Mode = "organization" | "individual";
type Done = { name: string; count: number; review: boolean };

/** A pledge this big waits for the team before it counts (REVIEW in supabase/functions/submit-commitment). */
const REVIEW_OVER = 1_000_000;

/*
 * "Made to measure": the pledge form. It sends the same pledge every other form on the site does (the
 * submit-commitment function, then the team's contact list), with a note that it was made here (`campaign`), so it
 * counts in the season's total and in fashion's own. Someone who isn't signed in is emailed the usual sign-in link.
 */
export default function Pledge() {
  const m = useFashionCopy();
  const { lang } = useLanguage();
  const { user, signInWithMagicLink } = useAuth();
  const queryClient = useQueryClient();
  const band = useRef<HTMLDivElement>(null);
  const formTop = useRef<HTMLDivElement>(null);
  const closet = useCloset();

  const [mode, setMode] = useState<Mode>("organization");
  const [count, setCount] = useState<number>(START.organization);
  const [countText, setCountText] = useState(String(START.organization));
  const [org, setOrg] = useState("");
  const [site, setSite] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [contactOk, setContactOk] = useState(false);
  const [terms, setTerms] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const stops = STOPS[mode] as readonly number[];
  // where the number sits on the tape: at its stop, or part way between the two it falls between
  const at = useMemo(() => {
    const end = stops.length - 1;
    if (count >= stops[end]) return 1;
    for (let i = end - 1; i >= 0; i--) if (count >= stops[i]) return (i + Math.log(count / stops[i]) / Math.log(stops[i + 1] / stops[i])) / end;
    return 0;
  }, [count, stops]);

  const choose = (n: number) => {
    setCount(n);
    setCountText(String(n));
  };
  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    choose(START[next]);
  };
  const labelName = mode === "organization" ? org : `${first} ${last}`.trim();
  const n = count.toLocaleString(m.locale);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!role) return void toast.error(m.pledge.needRole);
    if (!user && !terms) return void toast.error(m.pledge.needTerms);
    if (count > MOST[mode]) return void toast.error(m.pledge.max.replace("{n}", MOST[mode].toLocaleString(m.locale)));
    setSending(true);
    const typed = site.trim();
    const website = typed && !/^https?:\/\//i.test(typed) ? `https://${typed}` : typed;
    const company = mode === "organization";
    try {
      const { error } = await supabase.functions.invoke("submit-commitment", {
        body: {
          type: mode,
          first_name: first.trim(),
          last_name: last.trim(),
          email: email.trim(),
          country,
          pledge_count: count,
          lang,
          source: arrival() ?? null,
          campaign: CAMPAIGN,
          campaign_role: role,
          campaign_contact_ok: contactOk,
          ...(company ? { org_name: org.trim(), org_website: website, org_type: "company", chapter: "" } : { help_role: "do_acts" }),
        },
      });
      if (error) {
        toast.error(isRateLimitedError(error) ? pickRateLimitCheer(lang) : m.pledge.error);
        return;
      }
      trackEvent("pledge_submitted", { pledge_type: mode, campaign_page: CAMPAIGN, ...(arrival() ?? {}) });
      // the team's contact list; the pledge itself is already saved
      void submitPPLForm("pledge", {
        fullName: company ? `${first} ${last} (${org})`.trim() : `${first} ${last}`.trim(),
        email: email.trim(),
        country,
        pledgeCount: count,
        message: `Kindness in fashion (LA Fashion Closet) | ${role}${company ? ` | Org: ${org} | Website: ${website}` : ""}`,
        mode,
        orgType: company ? "company" : undefined,
        helpRole: company ? undefined : "do_acts",
        campaign: CAMPAIGN,
      }).catch(() => {});
      if (!user)
        void signInWithMagicLink(email.trim(), first.trim() || undefined).then(({ error: mailError }) => {
          if (mailError) toast.error(getAuthErrorMessage(mailError));
        });
      setDone({ name: labelName, count, review: company && count > REVIEW_OVER });
      for (const queryKey of [TOTALS_KEY, ROW_KEY, ["home", "pledge-total"]]) void queryClient.invalidateQueries({ queryKey });
      window.setTimeout(() => {
        const el = formTop.current;
        if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 110, behavior: "smooth" });
      }, 60);
    } catch {
      toast.error(m.pledge.error);
    } finally {
      setSending(false);
    }
  }

  async function keepLabel(d: Done) {
    try {
      await saveLabel(await drawLabel({ name: d.name, count: d.count, closet, m }), m.share.text);
      trackEvent("fashion_label_saved");
    } catch {
      toast.error(m.pledge.error);
    }
  }

  const marks = [0, 0.5, 1].map((k) => ({ at: k, label: short(stops[Math.round(k * (stops.length - 1))], m.es) }));

  return (
    <section id="pledge" aria-labelledby="fk-pledge" className="md-sec relative scroll-mt-[56px] bg-white">
      {/* the menu's "Make a pledge" looks for this id, so on this page it comes here */}
      <span id="get-involved-inline" aria-hidden="true" className="absolute top-0" />
      <div className="fk-wrap fk-pledge pt-20 md:pt-28 lg:pt-36">
        <header className="fk-pledge__head">
          <h2 id="fk-pledge" className="fk-h2">
            {m.pledge.title1} <span className="fk-serif">{m.pledge.title2}</span>
          </h2>
          <p className="fk-body mt-5">{m.pledge.lede}</p>
        </header>

        <div className="fk-pledge__label">
          <div className="lg:sticky lg:top-[96px]">
            <CareLabel name={done?.name ?? labelName} count={done?.count ?? count} sewn={!!done} />
          </div>
        </div>

        <div ref={formTop} className="fk-pledge__form">
          {done ? (
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} role="status" className="lg:min-h-[46rem]">
              <h3 className="fk-h2 text-pkf-magenta">{m.pledge.doneTitle}</h3>
              <p className="fk-body mt-5">{m.pledge.doneBody}</p>
              {done.review && <p className="fk-body mt-4">{m.pledge.doneReview}</p>}
              {!user && <p className="fk-body mt-4">{m.pledge.doneEmail}</p>}
              <button type="button" className="btn-pkf btn-pkf--xl mt-8" onClick={() => void keepLabel(done)}>
                <Download size={22} aria-hidden="true" />
                {m.pledge.save}
              </button>
              <ShareButtons className="mt-8" />
              <button type="button" className="link-draw mt-10" onClick={() => setDone(null)}>
                {m.pledge.again}
              </button>
            </motion.div>
          ) : (
            <form onSubmit={submit} className="grid gap-8">
              <fieldset>
                <legend className="sr-only">{m.pledge.modeLabel}</legend>
                <div className="fk-switch">
                  {(["organization", "individual"] as const).map((k) => (
                    <label key={k} data-on={mode === k || undefined}>
                      <input type="radio" name="fk-mode" className="sr-only" checked={mode === k} onChange={() => switchMode(k)} />
                      {k === "organization" ? m.pledge.company : m.pledge.person}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                  <label htmlFor="fk-tape" className="fk-q">
                    {m.pledge.howMany}
                  </label>
                  <output htmlFor="fk-tape" className="fk-count tabular">
                    {n}
                  </output>
                </div>
                <Tape at={at} marks={marks} className="fk-tape--form mt-4">
                  <input
                    id="fk-tape"
                    type="range"
                    min={0}
                    max={stops.length - 1}
                    step={1}
                    value={Math.round(at * (stops.length - 1))}
                    aria-valuetext={`${n} ${count === 1 ? m.label.act : m.label.acts}`}
                    onChange={(e) => choose(stops[Number(e.target.value)])}
                  />
                </Tape>
                <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <label htmlFor="fk-exact" className="fk-small">
                    {m.pledge.exact}
                  </label>
                  <input
                    id="fk-exact"
                    className="fk-field fk-field--n tabular"
                    inputMode="numeric"
                    value={countText}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setCountText(raw);
                      if (raw) setCount(Math.min(MOST[mode], Math.max(1, Number(raw))));
                    }}
                    onBlur={() => choose(count)}
                  />
                </div>
                <p className="fk-small mt-3">{mode === "organization" ? m.pledge.teamHint : m.pledge.personHint}</p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {mode === "organization" && (
                  <>
                    <Field id="fk-org" label={m.pledge.companyName}>
                      <input id="fk-org" className="fk-field" required maxLength={120} autoComplete="organization" value={org} onChange={(e) => setOrg(e.target.value)} />
                    </Field>
                    <Field id="fk-site" label={m.pledge.website}>
                      <input id="fk-site" className="fk-field" required maxLength={200} inputMode="url" autoComplete="url" placeholder="yourbrand.com" pattern="(https?://)?[^\s.]+\.[^\s]{2,}" value={site} onChange={(e) => setSite(e.target.value)} />
                    </Field>
                  </>
                )}
                <Field id="fk-first" label={m.pledge.first}>
                  <input id="fk-first" className="fk-field" required maxLength={60} autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} />
                </Field>
                <Field id="fk-last" label={m.pledge.last}>
                  <input id="fk-last" className="fk-field" required maxLength={60} autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} />
                </Field>
                <Field id="fk-role" label={m.pledge.role}>
                  <select id="fk-role" className="fk-field" required value={role} onChange={(e) => setRole(e.target.value as Role)}>
                    <option value="" disabled>
                      {m.pledge.rolePick}
                    </option>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {m.roles[r]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="fk-country" label={m.pledge.country}>
                  <select id="fk-country" className="fk-field" required autoComplete="country-name" value={country} onChange={(e) => setCountry(e.target.value)}>
                    <option value="" disabled>
                      {m.pledge.countryPick}
                    </option>
                    {COUNTRIES.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="sm:col-span-2">
                  <Field id="fk-email" label={m.pledge.email}>
                    <input id="fk-email" className="fk-field" type="email" required maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </Field>
                </div>
              </div>

              <div className="grid gap-3">
                <p className="fk-small">{m.pledge.shared}</p>
                <label className="fk-tick">
                  <input type="checkbox" checked={contactOk} onChange={(e) => setContactOk(e.target.checked)} />
                  <span>{m.pledge.contactOk}</span>
                </label>
                {!user && (
                  <label className="fk-tick">
                    <input type="checkbox" required checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                    <span>
                      {m.pledge.terms}{" "}
                      <Link to="/terms" target="_blank" className="underline underline-offset-2">
                        {m.pledge.termsLink}
                      </Link>{" "}
                      {m.pledge.and}{" "}
                      <Link to="/privacy" target="_blank" className="underline underline-offset-2">
                        {m.pledge.privacyLink}
                      </Link>
                    </span>
                  </label>
                )}
              </div>

              <button type="submit" disabled={sending} className="btn-pkf btn-pkf--xl w-full disabled:opacity-80">
                {sending && <Loader2 size={22} className="animate-spin" aria-hidden="true" />}
                {sending ? m.pledge.sending : count === 1 ? m.pledge.submitOne : m.pledge.submit.replace("{n}", n)}
                {!sending && <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />}
              </button>
            </form>
          )}
        </div>
      </div>
      <div ref={band} className="md-band mt-8" />
      <Thread order={3} band={band} loopAt={0.36} />
    </section>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="fk-flabel">
        {label}
      </label>
      {children}
    </div>
  );
}

/** 1,000 as "1,000", 1,000,000 as "1 million". */
function short(n: number, es: boolean) {
  if (n === 1_000_000) return es ? "1 millón" : "1 million";
  return n.toLocaleString(es ? "es-PR" : "en-US");
}
