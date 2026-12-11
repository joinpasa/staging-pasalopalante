import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FadeUp } from "@/components/home/motion";
import { trackEvent } from "@/lib/analytics";
import { useFashionCopy } from "./copy";
import { useFrontRow } from "./data";

const CHAIRS = ["#d81b60", "#fdb813", "#00a3e0", "#f37023"];

function Chair({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 140 190" aria-hidden="true" className="fk-seat__chair">
      <g fill="none" stroke="#d4a574" strokeWidth="5" strokeLinecap="round">
        <path d="M30 8v104M110 8v104M50 14v84M70 12v86M90 14v84" />
        <path d="M27 10q43-10 86 0M28 52q42-8 84 0" strokeWidth="6" />
        <path d="M26 122l-6 64M114 122l6 64M44 124l-2 48M96 124l2 48M24 154h92" />
      </g>
      <path d="M20 104q50-13 100 0l4 20q-54 13-108 0z" fill={colour} />
      <path d="M16 124q54 13 108 0v6q-54 13-108 0z" fill={colour} style={{ filter: "brightness(.78)" }} />
    </svg>
  );
}

type Flash = { id: number; x: number; y: number; s: number };

/*
 * The companies that have pledged, on a row of gold runway chairs in LA Fashion Closet's dark room. Photographers'
 * flashes go off now and then behind the chairs, and wherever someone taps; a tapped chair is theirs to try.
 */
export default function FrontRow() {
  const m = useFashionCopy();
  const { data: seats = [] } = useFrontRow();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { amount: 0.25 });
  const next = useRef(0);
  const last = useRef(0);
  const [flashes, setFlashes] = useState<Flash[]>([]);
  const [mine, setMine] = useState<number | null>(null);
  const shown = seats.slice(0, 24);
  // always at least six chairs, always at least two free
  const free = Math.max(2, 6 - shown.length);

  const flash = useCallback(
    (x: number, y: number, s = 1) => {
      // never more than about two a second, so it can't strobe
      const now = performance.now();
      if (reduce || now - last.current < 450) return;
      last.current = now;
      const id = next.current++;
      setFlashes((f) => [...f.slice(-5), { id, x, y, s }]);
      window.setTimeout(() => setFlashes((f) => f.filter((k) => k.id !== id)), 900);
    },
    [reduce],
  );

  useEffect(() => {
    if (!seen || reduce) return;
    const t = window.setInterval(() => flash(50 + Math.random() * 46, 8 + Math.random() * 40, 0.5 + Math.random() * 0.6), 1500);
    return () => window.clearInterval(t);
  }, [seen, reduce, flash]);

  const tap = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    flash(((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100, 1.2);
  };
  const sit = (i: number) => {
    setMine(mine === i ? null : i);
    trackEvent("fashion_seat_tapped");
  };

  return (
    <section ref={ref} aria-labelledby="fk-row" className="fk-row" onPointerDown={tap}>
      <div aria-hidden="true" className="fk-row__pit">
        {flashes.map((f) => (
          <span key={f.id} className="fk-flash" style={{ left: `${f.x}%`, top: `${f.y}%`, ["--s" as string]: f.s } as CSSProperties} />
        ))}
      </div>
      <div className="fk-wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <FadeUp>
            <h2 id="fk-row" className="fk-h2 text-white">
              {m.row.title1} <span className="fk-serif fk-gold">{m.row.title2}</span>
            </h2>
            <p className="fk-body mt-5 text-white">{m.row.body}</p>
          </FadeUp>
          <FadeUp delay={0.1}>
            <a href="#pledge" className="btn-pkf btn-pkf--xl">
              {m.row.cta}
              <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
            </a>
          </FadeUp>
        </div>
      </div>
      <ul className="fk-seats">
        {shown.map((s, i) => (
          <li key={`${s.name}-${i}`} className="fk-seat">
            <div className="fk-seat__card">
              <strong className="fk-serif">{s.name}</strong>
              {s.country && <span>{s.country}</span>}
            </div>
            <Chair colour={CHAIRS[i % CHAIRS.length]} />
          </li>
        ))}
        {Array.from({ length: free }, (_, i) => (
          <motion.li key={`free-${i}`} className="fk-seat" animate={mine === i && !reduce ? { y: [0, -16, 0, -6, 0] } : { y: 0 }} transition={{ duration: 0.7 }}>
            <button type="button" className="fk-seat__card fk-seat__card--free" aria-pressed={mine === i} onClick={() => sit(i)}>
              <strong className="fk-serif">{mine === i ? m.row.mine : m.row.reserved}</strong>
              {mine !== i && <span>{m.row.forYou}</span>}
            </button>
            <Chair colour={CHAIRS[(shown.length + i) % CHAIRS.length]} />
            {mine === i && (
              <a href="#pledge" className="fk-seat__keep">
                {m.row.keep}
              </a>
            )}
          </motion.li>
        ))}
      </ul>
      <div aria-hidden="true" className="fk-row__floor" />
    </section>
  );
}
