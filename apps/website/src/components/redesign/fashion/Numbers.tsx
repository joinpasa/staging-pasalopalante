import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import RollingNumber from "@/components/brand/RollingNumber";
import Thread from "@/components/redesign/meditation/Thread";
import { FadeUp } from "@/components/home/motion";
import { usePledgeTotal } from "@/components/home/data";
import { GOAL } from "./config";
import { useFashionCopy } from "./copy";
import { useFashionTotals } from "./data";
import Tape from "./Tape";

function Word({ p, from, to, children, className = "" }: { p: MotionValue<number>; from: number; to: number; children: string; className?: string }) {
  const opacity = useTransform(p, [0, Math.max(0.001, from), Math.min(0.999, to), 1], [0.16, 0.16, 1, 1]);
  return <motion.span style={{ opacity }} className={className}>{children}</motion.span>;
}

/** The statement, whose words take their colour one by one as it scrolls up the screen. */
function Statement() {
  const m = useFashionCopy();
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 0.88", "end 0.5"] });
  const words = m.numbers.statement.split(" ");
  const last = m.numbers.statementEnd;
  if (reduce)
    return (
      <p className="fk-statement">
        {m.numbers.statement} <span className="fk-serif text-pkf-magenta">{last}</span>
      </p>
    );
  const n = words.length + 2;
  return (
    <p ref={ref} className="fk-statement">
      {words.map((w, i) => [<Word key={i} p={p} from={i / n} to={(i + 1.6) / n}>{w}</Word>, " "])}
      <Word p={p} from={words.length / n} to={1} className="fk-serif fk-statement__end text-pkf-magenta">{last}</Word>
    </p>
  );
}

/** Statement, the two running totals, and the world's measuring tape. */
export default function Numbers() {
  const m = useFashionCopy();
  const band = useRef<HTMLDivElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);
  const { data: world } = usePledgeTotal(true);
  const { data: fashion } = useFashionTotals();
  const acts = fashion?.acts ?? 0;
  const seen = useInView(tapeRef, { once: true, margin: "0px 0px -18% 0px" });
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (seen && world) setAt(world / GOAL);
  }, [seen, world]);

  const million = (n: number) => (n === 1000 ? (m.es ? "mil millones" : "1 billion") : `${n} ${m.es ? "millones" : "million"}`);

  return (
    <section className="md-sec relative bg-white" aria-label={m.numbers.world}>
      <div className="fk-wrap pb-16 pt-20 md:pb-24 md:pt-28 lg:pt-36">
        <Statement />
      </div>
      <div className="fk-split fk-split--totals">
        <div className="fk-split__la">
          <FadeUp>
            <p className="fk-label">{m.numbers.fashion}</p>
            {acts > 0 ? (
              <>
                <p className="fk-figure fk-gold"><RollingNumber value={acts} locale={m.locale} /></p>
                <p className="fk-note">{fashionNote(m, fashion!)}</p>
              </>
            ) : (
              <>
                <p className="fk-figure fk-serif fk-gold">{m.numbers.fashionNone}</p>
                <p className="fk-note">{m.numbers.fashionNoneNote}</p>
              </>
            )}
          </FadeUp>
        </div>
        <div className="fk-split__kf">
          <FadeUp delay={0.1}>
            <p className="fk-label">{m.numbers.world}</p>
            <p className="fk-figure"><RollingNumber value={world} locale={m.locale} placeholder="…" /></p>
            <p className="fk-note">{m.numbers.worldNote}</p>
          </FadeUp>
        </div>
      </div>
      <div className="fk-wrap pb-6">
        <div ref={tapeRef} className="pt-16 md:pt-20">
          <Tape
            at={at}
            className="fk-tape--slow"
            marks={[250, 500, 750, 1000].map((n) => ({ at: n / 1000, label: million(n) }))}
          />
          <p className="sr-only">{m.numbers.tapeLabel}: {world?.toLocaleString(m.locale)}</p>
          <p className="mt-8 flex flex-wrap justify-between gap-x-10 gap-y-2 text-[1.05rem] font-bold text-pkf-navy">
            <span>{m.numbers.both}</span>
            <span className="text-pkf-navy/75">{m.numbers.goal}</span>
          </p>
        </div>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={0} band={band} loopAt={0.3} />
    </section>
  );
}

function fashionNote(m: ReturnType<typeof useFashionCopy>, t: { organisations: number; people: number; countries: number }) {
  const es = m.es;
  const n = (v: number) => v.toLocaleString(m.locale);
  const parts: string[] = [];
  if (t.organisations) parts.push(`${n(t.organisations)} ${es ? (t.organisations === 1 ? "empresa" : "empresas") : t.organisations === 1 ? "company" : "companies"}`);
  if (t.people) parts.push(`${n(t.people)} ${es ? (t.people === 1 ? "persona" : "personas") : t.people === 1 ? "person" : "people"}`);
  const who = parts.join(es ? " y " : " and ");
  const where = `${n(t.countries)} ${es ? (t.countries === 1 ? "país" : "países") : t.countries === 1 ? "country" : "countries"}`;
  return es ? `actos de bondad de ${who}, en ${where}` : `acts of kindness from ${who} in ${where}`;
}
