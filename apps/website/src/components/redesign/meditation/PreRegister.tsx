import { ArrowRight, CalendarPlus, Check, ExternalLink, Facebook, Link2, Linkedin, Loader2, MessageCircle, Share2, Twitter } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { COUNTRIES } from "@shared/data/countries";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { DriftImg, Parallax } from "./scroll";
import { arrival } from "@/lib/attribution";
import { trackEvent } from "@/lib/analytics";
import { Wipe } from "@/components/redesign/story/ui";
import { HEARTFULNESS_REGISTER_URL, ICS_URL, PHOTOS, SHOW_COUNT_FROM, previewParam, shareUrl } from "./config";
import { useMeditationCopy } from "./copy";
import { isLocalPreview, sendRegistration, useRegistrationCount, type RegisterOutcome } from "./data";
import { useVisitorZone } from "./time";
import { useGoogleCalendarUrl } from "./WhenBlock";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * Our pre-registration: a short form so we can remind people and count interest, then a thank-you that sends them to
 * Heartfulness's own registration for the livestream link, the calendar, and sharing.
 *
 * It posts to the meditation-register edge function, which is written but not deployed until go-live. On the local
 * dev server nothing is ever sent (the dev server talks to the live database): the form validates and then shows the
 * thank-you with a "local preview" note. `?preview=thanks` opens the thank-you straight away for checking.
 */

type Errors = Partial<Record<"first" | "email" | "country" | "whatsapp", string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digits = (s: string) => s.replace(/\D/g, "");

export function ShareRow() {
  const m = useMeditationCopy();
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const text = m.thanks.shareText;
  const links = [
    {
      key: "whatsapp",
      label: "WhatsApp",
      icon: <MessageCircle size={19} aria-hidden="true" />,
      href: `https://wa.me/?text=${enc(`${text} ${shareUrl("whatsapp")}`)}`,
    },
    {
      key: "facebook",
      label: "Facebook",
      icon: <Facebook size={19} aria-hidden="true" />,
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl("facebook"))}`,
    },
    {
      key: "x",
      label: "X",
      icon: <Twitter size={19} aria-hidden="true" />,
      href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(shareUrl("x"))}`,
    },
    {
      key: "linkedin",
      label: "LinkedIn",
      icon: <Linkedin size={19} aria-hidden="true" />,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(shareUrl("linkedin"))}`,
    },
  ];
  const canNative =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof window !== "undefined" &&
    window.matchMedia?.("(pointer: coarse)").matches;
  async function native() {
    try {
      trackEvent("share_click", { method: "native", page: "meditation_day" });
      await navigator.share({ title: m.when.calTitle, text, url: shareUrl("share_sheet") });
    } catch {
      /* closed the sheet: nothing to do */
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text} ${shareUrl("copy_link")}`);
      trackEvent("share_click", { method: "copy_link", page: "meditation_day" });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the network links still work */
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {canNative && (
        <button type="button" onClick={native} className="md-chip">
          <Share2 size={18} aria-hidden="true" /> {m.thanks.s3T}
        </button>
      )}
      {links.map((l) => (
        <a
          key={l.key}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("share_click", { method: l.key, page: "meditation_day" })}
          className="md-chip"
        >
          {l.icon} {l.label}
        </a>
      ))}
      <button type="button" onClick={copy} className="md-chip">
        {copied ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
        {copied ? m.thanks.copied : m.thanks.copy}
      </button>
    </div>
  );
}

function Thanks({ name, pledge, local, onAgain }: { name: string; pledge: boolean; local: boolean; onAgain: () => void }) {
  const m = useMeditationCopy();
  const google = useGoogleCalendarUrl();
  const steps = [
    {
      n: 1,
      bar: "#00a3e0",
      t: m.thanks.s1T,
      b: m.thanks.s1B,
      body: (
        <a
          href={HEARTFULNESS_REGISTER_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("heartfulness_register_click", { placement: "thanks" })}
          className="btn-pkf text-base"
        >
          {m.thanks.s1Btn} <ExternalLink size={16} aria-hidden="true" />
        </a>
      ),
    },
    {
      n: 2,
      bar: "#fdb813",
      t: m.thanks.s2T,
      b: null,
      body: (
        <div className="flex flex-wrap gap-2.5">
          <a
            href={google}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("add_to_calendar_click", { placement: "meditation_thanks" })}
            className="md-chip"
          >
            <CalendarPlus size={18} aria-hidden="true" /> Google
          </a>
          <a href={ICS_URL} onClick={() => trackEvent("add_to_calendar_click", { placement: "meditation_thanks_ics" })} className="md-chip">
            <CalendarPlus size={18} aria-hidden="true" /> {m.when.ics}
          </a>
        </div>
      ),
    },
    { n: 3, bar: "#f37023", t: m.thanks.s3T, b: m.thanks.s3B, body: <ShareRow /> },
    ...(pledge
      ? [
          {
            n: 4,
            bar: "#d81b60",
            t: m.thanks.s4T,
            b: m.thanks.s4B,
            body: (
              <Link
                to="/commit?utm_source=pasalopalante&utm_medium=meditation_page&utm_campaign=wmd2026"
                onClick={() => trackEvent("pledge_click", { placement: "meditation_thanks" })}
                className="btn-pkf-line text-base"
              >
                {m.thanks.s4Btn} <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </Link>
            ),
          },
        ]
      : []),
  ];
  return (
    <div>
      {local && (
        <p className="mb-5 rounded-[4px] bg-white px-4 py-3 text-sm font-bold text-pkf-navy shadow-[0_0_0_2px_#fdb813]" role="note">
          {/* never shown on the live site: the form only skips sending on the local dev server */}
          {m.form.localPreview}
        </p>
      )}
      <h3
        className="text-pkf-navy"
        style={{ fontSize: "clamp(1.8rem, 1.1rem + 1.6vw, 2.6rem)", lineHeight: 1.05, letterSpacing: "-0.03em" }}
        tabIndex={-1}
        id="md-thanks-title"
      >
        <span className="hl-light block">{name ? m.thanks.t1.replace("{name}", name) : m.thanks.t1NoName}</span>
        <span className="hl-heavy block">{m.thanks.t2}</span>
      </h3>
      <ol className="mt-7 flex flex-col gap-3">
        {steps.map((s) => (
          <li key={s.n} className="relative overflow-hidden rounded-[6px] bg-white py-5 pe-5 ps-7 shadow-[0_0_0_2px_#dcecf5] md:py-6 md:pe-6">
            <span className="absolute inset-y-0 start-0 w-[6px]" style={{ background: s.bar }} aria-hidden="true" />
            <p className="flex items-baseline gap-3 text-lg font-extrabold leading-snug text-pkf-navy md:text-xl">
              <span className="tabular text-pkf-magenta">{s.n}</span>
              {s.t}
            </p>
            {s.b && <p className="mt-1.5 text-[0.96rem] font-medium leading-relaxed text-pkf-navy/85">{s.b}</p>}
            <div className="mt-4">{s.body}</div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onAgain} className="mt-6 text-sm font-bold text-pkf-navy underline underline-offset-4 hover:text-pkf-magenta">
        {m.thanks.again}
      </button>
    </div>
  );
}

export default function PreRegister() {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = useReducedMotion();
  const tz = useVisitorZone();
  const { data: count } = useRegistrationCount();
  const band = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState(() => (tz === "America/Puerto_Rico" ? "Puerto Rico" : ""));
  const [whatsapp, setWhatsapp] = useState("");
  const [reminders, setReminders] = useState(false);
  const [pledge, setPledge] = useState(false);
  const [trap, setTrap] = useState(""); // a field people never see; bots fill it in
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<RegisterOutcome | null>(null);
  const [done, setDone] = useState<{ local: boolean } | null>(() => (previewParam() === "thanks" ? { local: true } : null));
  // tells the phone's sticky Pre-register button it can go (only after a real registration, not the local preview)
  useEffect(() => {
    if (done && !done.local) window.dispatchEvent(new Event("md:registered"));
  }, [done]);
  const countries = useMemo(() => [...COUNTRIES].sort((a, b) => a.localeCompare(b)), []);

  function validate(): Errors {
    const e: Errors = {};
    if (!first.trim()) e.first = m.form.errFirst;
    if (!EMAIL.test(email.trim())) e.email = m.form.errEmail;
    if (!country) e.country = m.form.errCountry;
    if (whatsapp.trim()) {
      const n = digits(whatsapp).length;
      if (n < 7 || n > 15 || /[^\d\s+().-]/.test(whatsapp)) e.whatsapp = m.form.errWhatsapp;
    }
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setProblem(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const firstBad = (["first", "email", "country", "whatsapp"] as const).find((k) => e[k]);
      if (firstBad) document.getElementById(`md-${firstBad}`)?.focus();
      return;
    }
    if (trap) {
      // a bot: pretend it worked, send nothing
      setDone({ local: false });
      return;
    }
    if (isLocalPreview()) {
      setDone({ local: true });
      return;
    }
    setSending(true);
    const outcome = await sendRegistration({
      first_name: first.trim(),
      email: email.trim(),
      country,
      whatsapp: whatsapp.trim() || null,
      reminders,
      pledge_interest: pledge,
      lang,
      source: arrival() ?? null,
    });
    setSending(false);
    if (outcome === "ok") {
      trackEvent("meditation_preregister", { reminders, pledge_interest: pledge, has_whatsapp: !!whatsapp.trim(), ...(arrival() ?? {}) });
      setDone({ local: false });
      window.setTimeout(() => document.getElementById("md-thanks-title")?.focus(), 400);
    } else {
      setProblem(outcome);
    }
  }

  function again() {
    setFirst("");
    setEmail("");
    setWhatsapp("");
    setReminders(false);
    setPledge(false);
    setErrors({});
    setProblem(null);
    setDone(null);
  }

  const label = "mb-1.5 block text-[0.98rem] font-extrabold text-pkf-navy";
  const err = (k: keyof Errors) =>
    errors[k] ? (
      <p id={`md-${k}-err`} className="mt-1.5 text-sm font-bold text-pkf-magenta">
        {errors[k]}
      </p>
    ) : null;
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });
  const showCount = count != null && count >= SHOW_COUNT_FROM;

  return (
    <section id="register" className="relative scroll-mt-20 md-sec bg-white">
      <div className={`${WRAP} grid grid-cols-1 gap-12 pt-10 md:pt-14 lg:grid-cols-12 lg:gap-14`}>
        <div className="lg:col-span-5">
          <RiseHeadline
            className="display-lg text-pkf-navy"
            lines={[{ segs: [{ text: m.form.h2a, className: "hl-light" }] }, { segs: [{ text: m.form.h2b, className: "hl-heavy" }] }]}
          />
          <motion.p {...fade(0.08)} className="lede mt-6 font-medium">
            {m.form.body}
          </motion.p>
          {showCount && (
            <p className="mt-6 text-lg font-bold text-pkf-navy">
              {m.counter.sofar.split("{n}").map((part, i) => (
                <span key={i}>
                  {i > 0 && <span className="text-3xl font-extrabold tracking-[-0.03em]">{new Intl.NumberFormat(lang === "es" ? "es-PR" : "en-US").format(count)}</span>}
                  {part}
                </span>
              ))}
            </p>
          )}
          <Wipe from="bottom" className="photo-card mt-9 hidden aspect-[3/2] w-full lg:block">
            <DriftImg
              src={PHOTOS.pair.src}
              srcSet={`${PHOTOS.pair.small} 700w, ${PHOTOS.pair.src} 1200w`}
              sizes="(min-width: 1024px) 480px, 92vw"
              alt=""
              loading="lazy"
              decoding="async"
              style={{ objectPosition: "60% 35%" }}
            />
          </Wipe>
        </div>

        <div className="relative lg:col-span-7">
          {/* a gold block behind the card */}
          <Parallax className="!absolute -end-2 top-6 bottom-[-18px] start-8 md:-end-5 md:start-14" from={60} to={-40}>
            <span aria-hidden="true" className="absolute inset-0 rounded-[6px]" style={{ background: "#fdb813" }} />
          </Parallax>
          <div ref={formRef} className="relative rounded-[6px] bg-white p-6 shadow-[0_0_0_2px_#0e234b,0_40px_70px_-44px_rgba(14,35,75,0.8)] md:p-9">
            <AnimatePresence mode="wait" initial={false}>
              {done ? (
                <motion.div
                  key="thanks"
                  initial={reduce ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <Thanks name={first.trim()} pledge={pledge || previewParam() === "thanks"} local={done.local} onAgain={again} />
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  noValidate
                  onSubmit={onSubmit}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col gap-5"
                  aria-describedby="md-form-note"
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="md-first" className={label}>
                        {m.form.firstName}
                      </label>
                      <input
                        id="md-first"
                        name="first_name"
                        autoCapitalize="words"
                        enterKeyHint="next"
                        className="md-field"
                        value={first}
                        onChange={(e) => setFirst(e.target.value)}
                        autoComplete="given-name"
                        maxLength={60}
                        required
                        aria-invalid={errors.first ? true : undefined}
                        aria-describedby={errors.first ? "md-first-err" : undefined}
                      />
                      {err("first")}
                    </div>
                    <div>
                      <label htmlFor="md-email" className={label}>
                        {m.form.email}
                      </label>
                      <input
                        id="md-email"
                        name="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        type="email"
                        inputMode="email"
                        className="md-field"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        maxLength={200}
                        required
                        aria-invalid={errors.email ? true : undefined}
                        aria-describedby={errors.email ? "md-email-err" : undefined}
                      />
                      {err("email")}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="md-country" className={label}>
                      {m.form.country}
                    </label>
                    <select
                      id="md-country"
                      name="country"
                      className="md-field"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      autoComplete="country-name"
                      required
                      aria-invalid={errors.country ? true : undefined}
                      aria-describedby={errors.country ? "md-country-err" : undefined}
                    >
                      <option value="">{m.form.countryPick}</option>
                      {countries.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {err("country")}
                  </div>

                  <div>
                    <label htmlFor="md-whatsapp" className={label}>
                      {m.form.whatsapp}
                    </label>
                    <input
                      id="md-whatsapp"
                      name="whatsapp"
                      enterKeyHint="done"
                      type="tel"
                      inputMode="tel"
                      className="md-field"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      autoComplete="tel"
                      maxLength={24}
                      placeholder="+1 787 555 0100"
                      aria-invalid={errors.whatsapp ? true : undefined}
                      aria-describedby={errors.whatsapp ? "md-whatsapp-err md-whatsapp-help" : "md-whatsapp-help"}
                    />
                    <p id="md-whatsapp-help" className="mt-1.5 text-sm font-medium text-pkf-navy/80">
                      {m.form.whatsappHelp}
                    </p>
                    {err("whatsapp")}
                  </div>

                  {/* never shown: a field only bots fill in */}
                  <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                    <label htmlFor="md-website">Website</label>
                    <input id="md-website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
                  </div>

                  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-[0.98rem] font-semibold leading-relaxed text-pkf-navy">
                    <input type="checkbox" className="md-check" checked={reminders} onChange={(e) => setReminders(e.target.checked)} />
                    <span>{m.form.reminders}</span>
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-[0.98rem] font-semibold leading-relaxed text-pkf-navy">
                    <input type="checkbox" className="md-check" checked={pledge} onChange={(e) => setPledge(e.target.checked)} />
                    <span>{m.form.pledge}</span>
                  </label>

                  {problem && (
                    <div
                      role="alert"
                      className="rounded-[4px] bg-white px-4 py-4 text-[0.98rem] font-semibold leading-relaxed text-pkf-navy shadow-[0_0_0_2px_#f37023]"
                    >
                      <p>{problem === "not_live" ? m.form.notLive : problem === "rate_limited" ? m.form.rateLimited : m.form.error}</p>
                      <a
                        href={HEARTFULNESS_REGISTER_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent("heartfulness_register_click", { placement: "form_fallback" })}
                        className="mt-3 inline-flex items-center gap-1.5 font-extrabold text-pkf-magenta underline underline-offset-4"
                      >
                        {m.thanks.s1Btn} <ExternalLink size={15} aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  <div className="flex flex-col items-start gap-4 pt-1">
                    <button type="submit" disabled={sending} className="btn-pkf btn-pkf--xl w-full justify-center disabled:opacity-80 sm:w-auto">
                      {sending ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : null}
                      {sending ? m.form.sending : m.form.submit}
                      {!sending && <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />}
                    </button>
                    <p id="md-form-note" className="text-sm font-medium leading-relaxed text-pkf-navy/80">
                      {m.form.privacy}{" "}
                      <Link to="/privacy" className="font-bold text-pkf-navy underline underline-offset-2 hover:text-pkf-magenta">
                        {m.form.privacyLink}
                      </Link>
                      .
                    </p>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      {/* below the form until lg, the gold block hangs down into this space as it scrolls: the band starts clear of it */}
      <div ref={band} className="md-band mt-12 lg:mt-0" />
      <Thread order={8} band={band} loopAt={0.3} tuck={formRef} />
    </section>
  );
}
