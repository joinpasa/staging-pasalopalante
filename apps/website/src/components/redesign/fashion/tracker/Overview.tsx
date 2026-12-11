import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import Segments from "./Segments";
import { roleName, viaName, whoIs, type TrackedPledge } from "./api";

const DAY = 86_400_000;
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
const short = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 0, label: "All season" },
] as const;

/** How a figure compares with the same stretch just before: a percentage, or the plain number while that was zero. */
function change(now: number, before: number): { up: boolean; text: string } | null {
  if (now === before) return null;
  if (before === 0) return { up: true, text: `${num(now)} more` };
  return { up: now > before, text: `${num(Math.abs(((now - before) / before) * 100))}% ${now > before ? "more" : "less"}` };
}

function Tile({ label, value, delta, against }: { label: string; value: number; delta: ReturnType<typeof change>; against: string }) {
  return (
    <div className="ft-tile">
      <p className="ft-tile__label">{label}</p>
      <p className="ft-tile__value tabular">{num(value)}</p>
      <p className="ft-tile__delta" data-up={delta ? delta.up : undefined}>
        {delta ? (
          <>
            {delta.up ? <ArrowUp size={17} aria-hidden="true" /> : <ArrowDown size={17} aria-hidden="true" />}
            <span>
              {delta.text} <span className="ft-tile__than">than {against}</span>
            </span>
          </>
        ) : (
          <span>
            No change<span className="ft-tile__than"> from {against}</span>
          </span>
        )}
      </p>
    </div>
  );
}

const summary = (list: TrackedPledge[]) => ({
  acts: list.reduce((s, p) => s + p.acts, 0),
  companies: list.filter((p) => p.kind === "company").length,
  people: list.filter((p) => p.kind === "person").length,
  countries: new Set(list.map((p) => p.country).filter(Boolean)).size,
});

type Split = "role" | "via" | "country";
type Measure = "pledges" | "acts";

export default function Overview({ pledges, world }: { pledges: TrackedPledge[]; world: number }) {
  const [range, setRange] = useState<number>(30);
  const [measure, setMeasure] = useState<Measure>("pledges");
  const [split, setSplit] = useState<Split>("role");

  const counted = useMemo(() => pledges.filter((p) => p.state === "counted").map((p) => ({ p, t: new Date(p.at).getTime() })), [pledges]);
  const checking = pledges.filter((p) => p.state === "checking");

  const view = useMemo(() => {
    const now = Date.now();
    const today = startOfDay(now);
    const firstEver = counted.length ? Math.min(...counted.map((c) => c.t)) : today;
    const from = range ? startOfDay(today - (range - 1) * DAY + 12 * 3_600_000) : startOfDay(Math.min(firstEver, today - 13 * DAY));
    const inRange = counted.filter((c) => c.t >= from);
    // the season compares this week with the rest; the others compare with the same stretch just before
    const compare = range || 7;
    const since = startOfDay(today - (compare - 1) * DAY + 12 * 3_600_000);
    const latest = counted.filter((c) => c.t >= since).map((c) => c.p);
    const earlier = counted.filter((c) => c.t < since && c.t >= since - compare * DAY).map((c) => c.p);
    // one bar a day, or one a week once the season is long
    const days: number[] = [];
    for (const d = new Date(from); d.getTime() <= now; d.setDate(d.getDate() + 1)) days.push(d.getTime());
    const step = days.length > 62 ? 7 : 1;
    const starts = days.filter((_, i) => i % step === 0);
    const bars = starts.map((t, i) => {
      const end = starts[i + 1] ?? Infinity;
      const list = inRange.filter((c) => c.t >= t && c.t < end);
      return { t, pledges: list.length, acts: list.reduce((s, c) => s + c.p.acts, 0) };
    });
    return { list: inRange.map((c) => c.p), latest, earlier, bars, step, against: `the ${compare} days before` };
  }, [counted, range]);

  const s = summary(view.list);
  const now = summary(view.latest);
  const was = summary(view.earlier);
  const ofWorld = world > 0 && s.acts > 0 ? (s.acts / world) * 100 : 0;

  const groups = useMemo(() => {
    const name = (p: TrackedPledge) => (split === "role" ? roleName(p.role) : split === "via" ? viaName(p.via) : p.country || "Not said");
    const by = new Map<string, { pledges: number; acts: number }>();
    for (const p of view.list) {
      const g = by.get(name(p)) ?? { pledges: 0, acts: 0 };
      g.pledges += 1;
      g.acts += p.acts;
      by.set(name(p), g);
    }
    const rows = [...by].map(([label, g]) => ({ label, value: g[measure] })).sort((a, b) => b.value - a.value);
    const top = rows.slice(0, 6);
    const rest = rows.slice(6).reduce((t, r) => t + r.value, 0);
    return rest ? [...top, { label: "Everything else", value: rest }] : top;
  }, [view.list, split, measure]);

  return (
    <>
      <div className="ft-filters">
        <Segments label="Dates" value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r.days as number, label: r.label }))} />
        <Segments
          label="Show the charts in"
          value={measure}
          onChange={setMeasure}
          options={[
            { value: "pledges", label: "Pledges" },
            { value: "acts", label: "Acts of kindness" },
          ]}
        />
      </div>

      <div className="ft-tiles">
        <Tile label="Acts of kindness pledged" value={s.acts} delta={change(now.acts, was.acts)} against={view.against} />
        <Tile label="Companies" value={s.companies} delta={change(now.companies, was.companies)} against={view.against} />
        <Tile label="People" value={s.people} delta={change(now.people, was.people)} against={view.against} />
        <Tile label="Countries" value={s.countries} delta={change(now.countries, was.countries)} against={view.against} />
      </div>

      <div className="ft-grid">
        <Panel title={`${measure === "pledges" ? "Pledges" : "Acts of kindness"} ${view.step === 7 ? "each week" : "each day"}`}>
          <Bars bars={view.bars.map((b) => ({ t: b.t, value: b[measure] }))} unit={measure === "pledges" ? ["pledge", "pledges"] : ["act of kindness", "acts of kindness"]} week={view.step === 7} />
        </Panel>
        <Panel
          title="Who and where"
          aside={
            <Segments
              label="Group by"
              value={split}
              onChange={setSplit}
              options={[
                { value: "role", label: "What they do" },
                { value: "via", label: "Came from" },
                { value: "country", label: "Country" },
              ]}
            />
          }
        >
          {groups.length ? <Ranks rows={groups} /> : <p className="ft-empty">Nothing in these dates yet.</p>}
        </Panel>
      </div>

      <div className="ft-notes">
        {world > 0 && (
          <p>
            The whole world has pledged <strong className="tabular">{num(world)}</strong> acts of kindness this season, and every fashion pledge is part of that number
            {ofWorld >= 0.01 ? <>: {ofWorld.toLocaleString("en-US", { maximumFractionDigits: 2 })}% of it so far.</> : "."}
          </p>
        )}
        {checking.length > 0 && (
          <p>
            {checking.length === 1 ? `${whoIs(checking[0])} made a very large pledge (${num(checking[0].acts)}), and Kindness Forward is confirming it before it counts.` : `${checking.length} very large pledges are being confirmed by Kindness Forward before they count.`}
          </p>
        )}
      </div>
    </>
  );
}

function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="ft-panel">
      <header className="ft-panel__head">
        <h2 className="ft-h">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** A round number at or just above `n`, that halves to a whole one. */
function roof(n: number) {
  if (n <= 2) return 2;
  const p = 10 ** Math.floor(Math.log10(n));
  for (const k of [1, 2, 4, 6, 8, 10]) if (k * p >= n && (k * p) % 2 === 0) return k * p;
  return 10 * p;
}

function Bars({ bars, unit, week }: { bars: { t: number; value: number }[]; unit: [string, string]; week: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const top = roof(Math.max(...bars.map((b) => b.value), 0));
  const every = Math.max(1, Math.ceil(bars.length / 6));
  const say = (b: { t: number; value: number }) => `${num(b.value)} ${b.value === 1 ? unit[0] : unit[1]}`;
  const hot = at === null ? null : bars[at];
  const total = bars.reduce((s, b) => s + b.value, 0);
  return (
    <div className="ft-chart" role="img" aria-label={`${num(total)} ${total === 1 ? unit[0] : unit[1]} from ${short(bars[0].t)} to today. The Pledges tab lists every one.`}>
      <div className="ft-chart__plot" onPointerLeave={() => setAt(null)}>
        {[1, 0.5, 0].map((k) => (
          <div key={k} className="ft-chart__line" style={{ bottom: `${k * 100}%` }}>
            <span className="tabular">{num(top * k)}</span>
          </div>
        ))}
        <div className="ft-chart__bars">
          {bars.map((b, i) => (
            <div key={b.t} className="ft-bar" data-hot={i === at || undefined} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
              <span style={{ height: b.value ? `max(4px, ${(b.value / top) * 100}%)` : 0 }} />
            </div>
          ))}
        </div>
        {hot && at !== null && (
          <div className="ft-tip" style={{ left: `clamp(76px, ${((at + 0.5) / bars.length) * 100}%, calc(100% - 76px))` }}>
            <strong>{say(hot)}</strong>
            <span>{week ? `Week of ${short(hot.t)}` : short(hot.t)}</span>
          </div>
        )}
      </div>
      <div className="ft-chart__days" aria-hidden="true">
        {bars.map((b, i) => ((bars.length - 1 - i) % every === 0 ? <span key={b.t} style={{ left: `${((i + 0.5) / bars.length) * 100}%` }} data-end={i === bars.length - 1 || undefined}>{i === bars.length - 1 && !week ? "Today" : short(b.t)}</span> : null))}
      </div>
    </div>
  );
}

function Ranks({ rows }: { rows: { label: string; value: number }[] }) {
  const top = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ol className="ft-ranks">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="ft-ranks__label">{r.label}</span>
          <span className="ft-ranks__value tabular">{num(r.value)}</span>
          <span className="ft-ranks__bar" aria-hidden="true">
            <span style={{ width: `${(r.value / top) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}
