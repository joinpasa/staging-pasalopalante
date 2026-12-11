import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, ArrowRight, Check, Loader2 } from "lucide-react";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { isRateLimitedError } from "@shared/lib/rateLimitCheer";
import SEO from "@/components/SEO";
import "@/components/redesign/involve/involve.css";

/*
 * /requests (Edith, 11 Dec 2026): the team's private form for website and social media requests. Each one is emailed
 * to Simone by the team-request edge function. It opens with a private link, /requests#k=<key>: the script at the top
 * of index.html moves the key from the address into this browser, and from there it only goes to that function.
 * English only, and linked from nowhere.
 */

const KEY_STORE = "team-requests-key";
const NAME_STORE = "team-requests-name";
const AREAS = [
  ["website", "Website"],
  ["social", "Social media"],
  ["other", "Something else"],
] as const;
type Area = (typeof AREAS)[number][0];
type Field = "area" | "message" | "link" | "name";
type Status = "idle" | "sending" | "sent" | "error" | "limited" | "closed";

const MAX = 4000;

function stored(name: string): string {
  try {
    return localStorage.getItem(name) ?? "";
  } catch {
    return "";
  }
}

function readKey(): string {
  return stored(KEY_STORE) || (/[#&]k=([\w-]{20,200})/.exec(window.location.hash)?.[1] ?? "");
}

/** A link as typed, with https:// added to "www.example.org"; null when it isn't a web address. */
function webLink(raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  const full = /^https?:\/\//i.test(s) ? s : /^[^\s/]+\.[^\s]+$/.test(s) ? `https://${s}` : s;
  try {
    const u = new URL(full);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? full : null;
  } catch {
    return null;
  }
}

const today = () => new Date().toLocaleDateString("en-CA");

const input =
  "block w-full min-w-0 rounded-[4px] border-2 bg-white px-4 text-[1.05rem] font-semibold text-pkf-navy outline-none transition-colors placeholder:font-medium placeholder:text-pkf-navy/60 focus:border-pkf-sky focus:ring-4 focus:ring-pkf-sky/25";
const border = (bad: boolean) => (bad ? "border-pkf-magenta" : "border-pkf-navy/25 hover:border-pkf-navy/55");
const label = "mb-2 block text-[0.98rem] font-850 text-pkf-navy";
const optional = <span className="font-semibold text-pkf-navy/75"> (if you like)</span>;

export default function RequestsPage() {
  const [key, setKey] = useState(readKey);
  // opening the private link while this page is already open
  useEffect(() => {
    const again = () => setKey(readKey());
    window.addEventListener("hashchange", again);
    return () => window.removeEventListener("hashchange", again);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-pkf-sky text-pkf-navy">
      <SEO title="Website and social media requests | Kindness Forward" description="A private page for the Kindness Forward team." path="/requests" siteUrl="https://passkindnessforward.com" noindex />
      <header className="bg-white">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center px-5 md:px-10">
          <a href="/" className="inline-flex min-h-[44px] items-center">
            <img src="/logo-PKF-horizontal-color@2x.png" alt="Kindness Forward" width={1098} height={320} className="h-11 w-auto" />
          </a>
        </div>
      </header>
      <main className="inv-page mx-auto grid w-full max-w-[1200px] grow grid-cols-1 content-start gap-8 px-5 pb-28 pt-10 md:px-10 md:py-16 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h1 className="display-lg hl-heavy">What would you like made or changed?</h1>
          <p className="mt-5 max-w-[36ch] text-pretty text-lg font-semibold leading-relaxed">
            Send us your requests for the website or social media, one at a time. They go straight to Simone's inbox.
          </p>
        </div>
        <div className="self-start rounded-[6px] bg-white p-5 shadow-[0_30px_60px_-40px_rgba(14,35,75,0.7)] sm:p-8 md:p-10 lg:col-span-7">
          {key ? (
            <RequestForm linkKey={key} />
          ) : (
            <>
              <h2 className="text-2xl font-850 leading-tight">This page opens with a private link</h2>
              <p className="mt-3 text-lg font-semibold leading-relaxed">Please open it from the link Simone sent you. If you can't find it, ask Simone to send it again.</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function RequestForm({ linkKey }: { linkKey: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [area, setArea] = useState<Area | "">("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [date, setDate] = useState("");
  const [name, setName] = useState(() => stored(NAME_STORE));
  const [honey, setHoney] = useState("");
  const [tried, setTried] = useState(false);
  const thanks = useRef<HTMLHeadingElement>(null);

  const errors: Partial<Record<Field, string>> = {};
  if (!area) errors.area = "Please choose one.";
  if (!message.trim()) errors.message = "Please tell us what you'd like.";
  else if ([...message.trim()].length > MAX) errors.message = `That's a little long for one request. Please keep it under ${MAX.toLocaleString("en-US")} characters.`;
  if (webLink(link) === null) errors.link = "That doesn't look like a web address.";
  if (!name.trim()) errors.name = "Please add your name.";
  // nothing is marked wrong until someone has tried to send
  const shown = tried ? errors : {};

  useEffect(() => {
    if (status === "sent") thanks.current?.focus();
  }, [status]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setTried(true);
    const first = (["area", "message", "link", "name"] as Field[]).find((f) => errors[f]);
    if (first) {
      document.getElementById(first === "area" ? "rq-area-website" : `rq-${first}`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const { error } = await supabasePublic.functions.invoke("team-request", {
        body: { key: linkKey, area, message: message.trim(), link: webLink(link), needed_by: date, name: name.trim(), website: honey },
      });
      if (error) {
        const code = (error as { context?: { status?: number } }).context?.status;
        setStatus(code === 401 ? "closed" : isRateLimitedError(error) ? "limited" : "error");
        return;
      }
    } catch {
      setStatus("error");
      return;
    }
    try {
      localStorage.setItem(NAME_STORE, name.trim());
    } catch {
      /* storage blocked: the name is typed again next time */
    }
    setArea("");
    setMessage("");
    setLink("");
    setDate("");
    setTried(false);
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div role="status">
        <span className="flex h-14 w-14 items-center justify-center rounded-[6px] bg-pkf-gold" aria-hidden="true">
          <Check size={30} strokeWidth={3.2} />
        </span>
        <h2 ref={thanks} tabIndex={-1} className="mt-6 text-[2rem] font-850 leading-[1.1] tracking-[-0.03em] outline-none focus-visible:outline-none">
          Thank you, {name.trim().split(/\s+/)[0]}
        </h2>
        <p className="mt-3 text-lg font-semibold leading-relaxed">Your request is on its way to Simone.</p>
        <button type="button" className="inv-btn-navy mt-8 min-h-[52px]" onClick={() => setStatus("idle")}>
          Send another
          <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="relative">
      {/* a field people never see: only a script fills it in */}
      <div aria-hidden="true" className="absolute -start-[9999px] top-0 h-px w-px overflow-hidden">
        <label htmlFor="rq-website">Website</label>
        <input id="rq-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} />
      </div>

      <fieldset aria-describedby={shown.area ? "rq-area-error" : undefined}>
        <legend className={label}>What is it for?</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {AREAS.map(([id, text]) => (
            <label
              key={id}
              htmlFor={`rq-area-${id}`}
              className={`relative flex min-h-[54px] cursor-pointer items-center justify-between gap-2 rounded-[4px] border-2 px-4 text-[1.05rem] font-850 leading-tight transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pkf-sky/40 ${
                area === id ? "border-pkf-navy bg-pkf-gold" : shown.area ? "border-pkf-magenta" : "border-pkf-navy/25 hover:border-pkf-navy/55"
              }`}
            >
              <input id={`rq-area-${id}`} type="radio" name="area" value={id} checked={area === id} onChange={() => setArea(id)} className="sr-only" />
              {text}
              {area === id && <Check size={20} strokeWidth={3.2} aria-hidden="true" />}
            </label>
          ))}
        </div>
        <Problem id="rq-area-error" text={shown.area} />
      </fieldset>

      <div className="mt-6">
        <label htmlFor="rq-message" className={label}>
          What would you like?
        </label>
        <textarea
          id="rq-message"
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={!!shown.message}
          aria-describedby={shown.message ? "rq-message-error" : undefined}
          className={`${input} min-h-[150px] resize-y py-3.5 leading-relaxed ${border(!!shown.message)}`}
        />
        <Problem id="rq-message-error" text={shown.message} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="rq-link" className={label}>
            A link to a page, post or file{optional}
          </label>
          <input
            id="rq-link"
            type="url"
            inputMode="url"
            autoComplete="off"
            maxLength={600}
            placeholder="https://"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            aria-invalid={!!shown.link}
            aria-describedby={shown.link ? "rq-link-error" : undefined}
            className={`${input} h-14 ${border(!!shown.link)}`}
          />
          <Problem id="rq-link-error" text={shown.link} />
        </div>
        <div className="min-w-0">
          <label htmlFor="rq-date" className={label}>
            Needed by{optional}
          </label>
          <input id="rq-date" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} className={`${input} h-14 appearance-none ${border(false)}`} />
        </div>
        <div className="min-w-0">
          <label htmlFor="rq-name" className={label}>
            Your name
          </label>
          <input
            id="rq-name"
            type="text"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!shown.name}
            aria-describedby={shown.name ? "rq-name-error" : undefined}
            className={`${input} h-14 ${border(!!shown.name)}`}
          />
          <Problem id="rq-name-error" text={shown.name} />
        </div>
      </div>

      <div aria-live="polite">
        {status === "error" && <Notice>Your request didn't go through, and everything you wrote is still here. Please try again in a moment, or message Simone directly.</Notice>}
        {status === "limited" && <Notice>That's a lot of requests in a short time. Everything you wrote is still here, so please try again in ten minutes.</Notice>}
        {status === "closed" && <Notice>This private link has been closed. Please ask Simone for a new one.</Notice>}
      </div>

      <button type="submit" disabled={status === "sending"} className="inv-btn-navy mt-8 min-h-[56px] w-full text-[1.05rem] disabled:cursor-wait disabled:opacity-80 sm:w-auto">
        {status === "sending" ? (
          <>
            <Loader2 size={20} className="animate-spin" aria-hidden="true" />
            Sending
          </>
        ) : (
          <>
            Send request
            <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

function Problem({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-bold text-pkf-magenta">
      <AlertCircle size={16} className="mt-px shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-7 flex items-start gap-3 rounded-[4px] border-s-[6px] border-pkf-magenta px-4 py-3.5 text-[0.98rem] font-semibold leading-snug shadow-[0_0_0_1px_#dcecf5]">
      <AlertCircle size={20} className="mt-px shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
