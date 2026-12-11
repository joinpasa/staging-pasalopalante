import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Loader2 } from "lucide-react";
import SEO from "@/components/SEO";
import { KF_LOGO_WHITE, LAFC_LOGO, LAFC_LOGO_SIZE } from "@/components/redesign/fashion/config";
import { keepKey, keyIn, readKey, TrackerError, useTracked, type Tracked } from "@/components/redesign/fashion/tracker/api";
import { exampleData } from "@/components/redesign/fashion/tracker/example";
import FrontRowTab from "@/components/redesign/fashion/tracker/FrontRowTab";
import Overview from "@/components/redesign/fashion/tracker/Overview";
import Pledges from "@/components/redesign/fashion/tracker/Pledges";
import ShareKit from "@/components/redesign/fashion/tracker/ShareKit";
import "@/components/redesign/fashion/fashion.css";
import "@/components/redesign/fashion/tracker/tracker.css";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "pledges", label: "Pledges" },
  { id: "row", label: "Front row" },
  { id: "kit", label: "Share kit" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/*
 * /fashion/tracker: LA Fashion Closet's private page, where they follow the pledges made through /fashion. Opened with
 * their private link (tracker/api.ts). Without it there is a form to paste it into, and an example with made-up names.
 */
export default function FashionTrackerPage() {
  const [key, setKey] = useState(readKey);
  const [example, setExample] = useState<Tracked | null>(null);
  const live = useTracked(example ? null : key);
  const badKey = live.error instanceof TrackerError && live.error.badKey;
  const data = example ?? (key ? live.data : undefined);

  function open(next: string | null) {
    keepKey(next);
    setKey(next);
  }

  return (
    <div className="fk-root ft-root">
      <SEO title="Fashion pledges | Kindness Forward and LA Fashion Closet" description="A private page for LA Fashion Closet." path="/fashion/tracker" siteUrl="https://passkindnessforward.com" noindex />
      <header className="ft-top">
        <div className="ft-wrap">
          <div className="fk-lockup">
            <img src={KF_LOGO_WHITE} alt="Kindness Forward" width={1098} height={320} className="fk-lockup__kf" />
            <span aria-hidden="true" className="fk-lockup__rule" />
            <img src={LAFC_LOGO} alt="LA Fashion Closet" {...LAFC_LOGO_SIZE} className="fk-lockup__la" />
          </div>
          <a href="/fashion" className="hidden sm:inline">
            The pledge page
          </a>
        </div>
      </header>
      <main className="ft-wrap">
        {data ? (
          <Board
            data={data}
            trackerKey={key}
            updated={example ? null : live.dataUpdatedAt}
            onLeave={example ? () => setExample(null) : () => open(null)}
            onExample={example ? (id, shown) => setExample({ ...example, pledges: example.pledges.map((p) => (p.id === id ? { ...p, shown } : p)) }) : undefined}
          />
        ) : key && live.isPending ? (
          <p className="flex items-center gap-3 py-20 text-[1.15rem] font-semibold" role="status">
            <Loader2 className="animate-spin" aria-hidden="true" />
            Opening your pledges
          </p>
        ) : (
          <Locked problem={badKey ? "bad" : live.error ? "down" : null} onKey={open} onRetry={() => void live.refetch()} onExample={() => setExample(exampleData())} />
        )}
      </main>
    </div>
  );
}

function Board({ data, trackerKey, updated, onLeave, onExample }: { data: Tracked; trackerKey: string | null; updated: number | null; onLeave: () => void; onExample?: (id: string, shown: boolean) => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  // left and right arrows move between the tabs
  function arrows(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length].id;
    setTab(next);
    document.getElementById(`ft-tab-${next}`)?.focus();
  }
  return (
    <>
      {onExample && (
        <p className="ft-example">
          <span>This is an example, and every name in it is made up.</span>
          <button type="button" onClick={onLeave}>
            Close the example
          </button>
        </p>
      )}
      <div className="ft-head">
        <h1 className="ft-title">
          Kindness <span className="fk-serif">in fashion</span>
        </h1>
        <div role="tablist" aria-label="Pages" className="ft-tabs" onKeyDown={arrows}>
          {TABS.map((t) => (
            <button key={t.id} id={`ft-tab-${t.id}`} type="button" role="tab" aria-selected={t.id === tab} aria-controls="ft-body" tabIndex={t.id === tab ? 0 : -1} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div id="ft-body" role="tabpanel" aria-labelledby={`ft-tab-${tab}`} className="ft-body">
        {tab === "overview" && <Overview pledges={data.pledges} world={data.world} />}
        {tab === "pledges" && <Pledges pledges={data.pledges} />}
        {tab === "row" && <FrontRowTab pledges={data.pledges} trackerKey={trackerKey} onExample={onExample} />}
        {tab === "kit" && <ShareKit />}
        {updated !== null && (
          <p className="ft-when">
            Updated at {new Date(updated).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            <button type="button" onClick={onLeave}>
              Sign out
            </button>
          </p>
        )}
      </div>
    </>
  );
}

function Locked({ problem, onKey, onRetry, onExample }: { problem: "bad" | "down" | null; onKey: (key: string | null) => void; onRetry: () => void; onExample: () => void }) {
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    const key = keyIn(text);
    setWrong(!key);
    if (key) onKey(key);
  }
  return (
    <div className="ft-lock">
      <h1 className="ft-title">
        Kindness <span className="fk-serif">in fashion</span>
      </h1>
      {problem === "down" ? (
        <>
          <p className="ft-lede mt-5">We couldn't reach your pledges just now. They're safe, so please try again in a moment.</p>
          <button type="button" className="btn-pkf mt-6" onClick={onRetry}>
            Try again
          </button>
        </>
      ) : (
        <>
          <p className="ft-lede mt-5">
            {problem === "bad"
              ? "That link doesn't open this page any more. Please ask Kindness Forward for a new one, then paste it here."
              : "This page is for LA Fashion Closet, and it opens with the private link Kindness Forward sent you."}
          </p>
          <form onSubmit={submit}>
            <label htmlFor="ft-key" className="sr-only">
              Your private link
            </label>
            <input id="ft-key" className="fk-field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your private link" autoComplete="off" spellCheck={false} aria-describedby={wrong ? "ft-key-wrong" : undefined} />
            <button type="submit" className="btn-pkf">
              Open
            </button>
          </form>
          {wrong && (
            <p id="ft-key-wrong" role="alert" className="mt-3 font-semibold text-pkf-magenta">
              That doesn't look like the whole link. Please copy it again from the message.
            </p>
          )}
        </>
      )}
      <p className="mt-8 text-[1.04rem]">
        <button type="button" className="font-bold underline underline-offset-4" onClick={onExample}>
          See an example with made-up names
        </button>
      </p>
    </div>
  );
}
