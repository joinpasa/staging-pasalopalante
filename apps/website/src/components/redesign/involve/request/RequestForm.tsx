import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Check, ChevronDown, Loader2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { isRateLimitedError } from "@shared/lib/rateLimitCheer";
import { COUNTRIES } from "@shared/data/countries";
import { EASE } from "@/lib/motion";
import { useInvolveCopy } from "../copy";

/** The edge function behind this form (supabase/functions/ambassador-request). */
const FUNCTION = "ambassador-request";
const KINDS = ["feature", "suggestion", "question", "other"] as const;
type Kind = (typeof KINDS)[number];
type Field = "name" | "email" | "kind" | "message" | "link";
type Status = "idle" | "sending" | "sent" | "error" | "limited";

const MIN = 10;
const MAX = 2000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Characters as the database counts them (an emoji is one), so both sides agree on the limits. */
const chars = (s: string) => [...s].length;

/** A link as typed, with https:// added when someone pastes "www.example.org"; null when it isn't a web address. */
function normaliseLink(raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  const withScheme = /^https?:\/\//i.test(s) ? s : /^[^\s/]+\.[^\s]+$/.test(s) ? `https://${s}` : s;
  try {
    const u = new URL(withScheme);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? withScheme : null;
  } catch {
    return null;
  }
}

// Only on the local dev server: /ambassadors/request?preview=sent (or error, limited) shows that state without
// sending anything, so the screens can be checked. import.meta.env.DEV is false in the production build.
function previewStatus(): Status {
  if (!import.meta.env.DEV || typeof window === "undefined") return "idle";
  const p = new URLSearchParams(window.location.search).get("preview");
  return p === "sent" || p === "error" || p === "limited" ? p : "idle";
}

const fieldBase =
  "block w-full rounded-[4px] border-2 bg-white px-4 text-[1.05rem] font-semibold text-pkf-navy outline-none transition-colors placeholder:font-medium placeholder:text-pkf-navy/50 focus:border-pkf-sky focus:ring-4 focus:ring-pkf-sky/25";
const fieldState = (bad: boolean) => (bad ? "border-pkf-magenta" : "border-pkf-navy/25 hover:border-pkf-navy/55");
const labelCls = "mb-2 block text-[0.98rem] font-850 text-pkf-navy";

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-bold text-pkf-magenta">
      <AlertCircle size={16} className="mt-px shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

/**
 * The ambassador request form (Edith, 9 Dec 2026): name, email, country (optional), what kind of request, the
 * message (10 to 2,000 characters) and an optional link, plus a hidden field only scripts fill in. It posts to the
 * ambassador-request edge function, which saves the request and emails the team inbox. If the function isn't live
 * yet, or the network fails, the visitor gets a friendly message and keeps what they wrote.
 */
export default function RequestForm() {
  const { lang } = useLanguage();
  const c = useInvolveCopy().ambassadorRequest;
  const reduce = useReducedMotion();
  const locale = lang === "es" ? "es-PR" : "en-US";

  const [status, setStatus] = useState<Status>(previewStatus);
  const [name, setName] = useState(status === "sent" ? "Ana Rivera" : "");
  const [email, setEmail] = useState(status === "sent" ? "ana@example.com" : "");
  const [country, setCountry] = useState("");
  const [kind, setKind] = useState<Kind | "">("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [honey, setHoney] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [tried, setTried] = useState(false);
  const [sentTo, setSentTo] = useState({ name: status === "sent" ? "Ana" : "", email: status === "sent" ? "ana@example.com" : "" });
  const thanksRef = useRef<HTMLHeadingElement>(null);

  const count = chars(message.trim());

  const validate = () => {
    const e: Partial<Record<Field, string>> = {};
    if (!name.trim()) e.name = c.errNameRequired;
    if (!EMAIL.test(email.trim())) e.email = c.errEmail;
    if (!kind) e.kind = c.errKind;
    if (count < MIN) e.message = c.errShort;
    else if (count > MAX) e.message = c.errLong;
    if (normaliseLink(link) === null) e.link = c.errLink;
    return e;
  };

  // once someone has tried to send, errors clear as they fix each field
  useEffect(() => {
    if (tried) setErrors(validate());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, email, kind, message, link, lang]);

  useEffect(() => {
    if (status === "sent") thanksRef.current?.focus();
  }, [status]);

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (status === "sending") return;
    setTried(true);
    const e = validate();
    setErrors(e);
    const firstBad = (["name", "email", "kind", "message", "link"] as Field[]).find((f) => e[f]);
    if (firstBad) {
      document.getElementById(firstBad === "kind" ? "ar-kind-feature" : `ar-${firstBad}`)?.focus();
      return;
    }
    const firstName = name.trim().split(/\s+/)[0];
    // the hidden field is filled in: a script, not a person. Look done, send nothing.
    if (honey) {
      setSentTo({ name: firstName, email: email.trim() });
      setStatus("sent");
      return;
    }
    setStatus("sending");
    try {
      const { error } = await supabasePublic.functions.invoke(FUNCTION, {
        body: {
          name: name.trim(),
          email: email.trim(),
          country: country || null,
          kind,
          message: message.trim(),
          link: normaliseLink(link) || null,
          website: honey,
          lang,
        },
      });
      if (error) {
        setStatus(isRateLimitedError(error) ? "limited" : "error");
        return;
      }
      setSentTo({ name: firstName, email: email.trim() });
      setMessage("");
      setLink("");
      setKind("");
      setTried(false);
      setErrors({});
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  const describe = (f: Field, hint?: string) => [errors[f] ? `ar-${f}-error` : "", hint ?? ""].filter(Boolean).join(" ") || undefined;
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === "sent" ? (
        <motion.div
          key="sent"
          role="status"
          className="flex flex-col items-start"
          initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0, y: -12 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <motion.span
            className="flex h-16 w-16 items-center justify-center rounded-[6px] bg-pkf-gold text-pkf-navy"
            initial={reduce ? false : { rotate: -12, scale: 0.4 }}
            animate={{ rotate: -3, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
            aria-hidden="true"
          >
            <Check size={34} strokeWidth={3.2} />
          </motion.span>
          <h3 ref={thanksRef} tabIndex={-1} className="mt-6 text-[2rem] font-850 leading-[1.05] tracking-[-0.03em] text-pkf-navy outline-none focus-visible:outline-none md:text-[2.5rem]">
            {c.thanks.replace("{name}", sentTo.name)}
          </h3>
          <p className="mt-4 max-w-[46ch] text-lg font-semibold leading-relaxed text-pkf-navy">
            {c.thanksBody.split("{email}")[0]}
            <span className="font-850 [overflow-wrap:anywhere]">{sentTo.email}</span>
            {c.thanksBody.split("{email}")[1]}
          </p>
          <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-7">
            <button
              type="button"
              className="inv-btn-navy"
              onClick={() => {
                setStatus("idle");
                requestAnimationFrame(() => document.getElementById("ar-kind-feature")?.focus());
              }}
            >
              {c.another}
              <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
            </button>
            <Link to="/get-involved/ambassadors" className="link-draw inline-flex min-h-[44px] items-center text-[0.98rem]">
              {c.backToAmbassadors}
            </Link>
          </div>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          onSubmit={onSubmit}
          className="relative"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {/* a field people never see: only a script fills it in */}
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
            <label htmlFor="ar-website">Website</label>
            <input id="ar-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="ar-name" className={labelCls}>
                {c.name}
              </label>
              <input
                id="ar-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name}
                aria-describedby={describe("name")}
                className={`${fieldBase} h-14 ${fieldState(!!errors.name)}`}
              />
              <FieldError id="ar-name-error" text={errors.name} />
            </div>
            <div>
              <label htmlFor="ar-email" className={labelCls}>
                {c.email}
              </label>
              <input
                id="ar-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={200}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                aria-describedby={describe("email")}
                className={`${fieldBase} h-14 ${fieldState(!!errors.email)}`}
              />
              <FieldError id="ar-email-error" text={errors.email} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ar-country" className={labelCls}>
                {c.country}
              </label>
              <div className="relative">
                <select
                  id="ar-country"
                  name="country"
                  autoComplete="country-name"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className={`${fieldBase} h-14 appearance-none pe-12 ${fieldState(false)} ${country ? "" : "text-pkf-navy/60"}`}
                >
                  <option value="">{c.countryPlaceholder}</option>
                  {COUNTRIES.map((n) => (
                    <option key={n} value={n} className="text-pkf-navy">
                      {n}
                    </option>
                  ))}
                </select>
                <ChevronDown size={20} className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-pkf-navy" aria-hidden="true" />
              </div>
            </div>
          </div>

          <fieldset className="mt-7" aria-describedby={errors.kind ? "ar-kind-error" : undefined}>
            <legend className={labelCls}>{c.kindLegend}</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {KINDS.map((k, i) => {
                const on = kind === k;
                const [title, hint] = c.kinds[k];
                return (
                  <label
                    key={k}
                    htmlFor={`ar-kind-${k}`}
                    className={`relative flex min-h-[84px] cursor-pointer flex-col justify-start gap-1 rounded-[4px] border-2 px-4 py-3.5 transition-[border-color,background-color,transform] duration-200 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pkf-sky/40 ${
                      on
                        ? `border-pkf-navy bg-pkf-gold ${i % 2 ? "rotate-[0.6deg]" : "rotate-[-0.6deg]"}`
                        : errors.kind
                          ? "border-pkf-magenta bg-white hover:border-pkf-navy"
                          : "border-pkf-navy/20 bg-white hover:border-pkf-navy/60"
                    }`}
                  >
                    <input
                      id={`ar-kind-${k}`}
                      type="radio"
                      name="kind"
                      value={k}
                      checked={on}
                      onChange={() => setKind(k)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between gap-2 text-[1.05rem] font-850 leading-tight text-pkf-navy">
                      {title}
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border-2 ${on ? "border-pkf-navy bg-pkf-navy text-white" : "border-pkf-navy/30"}`}
                        aria-hidden="true"
                      >
                        {on && <Check size={14} strokeWidth={3.5} />}
                      </span>
                    </span>
                    <span className="text-sm font-semibold leading-snug text-pkf-navy/80">{hint}</span>
                  </label>
                );
              })}
            </div>
            <FieldError id="ar-kind-error" text={errors.kind} />
          </fieldset>

          <div className="mt-7">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="ar-message" className={labelCls}>
                {c.message}
              </label>
              <span className={`text-sm font-bold tabular-nums ${count > MAX ? "text-pkf-magenta" : "text-pkf-navy/70"}`} aria-hidden="true">
                {new Intl.NumberFormat(locale).format(count)} / {new Intl.NumberFormat(locale).format(MAX)}
              </span>
            </div>
            <textarea
              id="ar-message"
              name="message"
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={c.messagePlaceholder}
              aria-invalid={!!errors.message}
              aria-describedby={describe("message", "ar-message-hint")}
              className={`${fieldBase} min-h-[180px] resize-y py-3.5 leading-relaxed ${fieldState(!!errors.message)}`}
            />
            <p id="ar-message-hint" className="mt-2 text-sm font-semibold text-pkf-navy/75">
              {c.messageHint}
            </p>
            <FieldError id="ar-message-error" text={errors.message} />
          </div>

          <div className="mt-6">
            <label htmlFor="ar-link" className={labelCls}>
              {c.link}
            </label>
            <input
              id="ar-link"
              name="link"
              type="url"
              inputMode="url"
              maxLength={600}
              placeholder="https://"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              aria-invalid={!!errors.link}
              aria-describedby={describe("link", "ar-link-hint")}
              className={`${fieldBase} h-14 ${fieldState(!!errors.link)}`}
            />
            <p id="ar-link-hint" className="mt-2 text-sm font-semibold text-pkf-navy/75">
              {c.linkHint}
            </p>
            <FieldError id="ar-link-error" text={errors.link} />
          </div>

          <div aria-live="polite">
            {(status === "error" || status === "limited") && (
              <motion.div
                role="alert"
                className={`mt-8 flex items-start gap-3 rounded-[4px] border-s-[6px] bg-white px-4 py-3.5 text-[0.98rem] font-semibold leading-snug text-pkf-navy shadow-[0_0_0_1px_#dcecf5] ${
                  status === "limited" ? "border-pkf-gold" : "border-pkf-magenta"
                }`}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <AlertCircle size={20} className="mt-px shrink-0" aria-hidden="true" />
                {status === "limited" ? (
                  <span className="min-w-0">{c.limited}</span>
                ) : (
                  <span className="min-w-0">
                    {c.failed}{" "}
                    <a href="mailto:info@passkindnessforward.com" className="font-850 underline decoration-2 underline-offset-4 [overflow-wrap:anywhere]">
                      info@passkindnessforward.com
                    </a>
                    .
                  </span>
                )}
              </motion.div>
            )}
            {tried && hasErrors && status !== "error" && status !== "limited" && (
              <p className="mt-8 text-[0.98rem] font-bold text-pkf-magenta">{c.errFixBelow}</p>
            )}
          </div>

          <div className="mt-8 flex flex-col items-start gap-4 border-t-2 border-pkf-hair pt-7 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[36ch] text-sm font-semibold leading-snug text-pkf-navy/80">{c.privacy}</p>
            <button type="submit" disabled={status === "sending"} className="inv-btn-navy w-full disabled:cursor-wait disabled:opacity-80 sm:w-auto">
              {status === "sending" ? (
                <>
                  <Loader2 size={20} className="animate-spin" aria-hidden="true" />
                  {c.sending}
                </>
              ) : (
                <>
                  {c.submit}
                  <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
