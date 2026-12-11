import { ArrowRight } from "lucide-react";
import { FadeUp } from "@/components/home/motion";
import { useFashionCopy } from "./copy";
import { useFrontRow } from "./data";

const CHAIRS = ["#d81b60", "#fdb813", "#00a3e0", "#f37023"];

function Chair({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 140 190" aria-hidden="true" className="fk-seat__chair">
      <g fill="none" stroke="#c99a63" strokeWidth="5" strokeLinecap="round">
        <path d="M30 8v104M110 8v104M50 14v84M70 12v86M90 14v84" />
        <path d="M27 10q43-10 86 0M28 52q42-8 84 0" strokeWidth="6" />
        <path d="M26 122l-6 64M114 122l6 64M44 124l-2 48M96 124l2 48M24 154h92" />
      </g>
      <path d="M20 104q50-13 100 0l4 20q-54 13-108 0z" fill={colour} />
      <path d="M16 124q54 13 108 0v6q-54 13-108 0z" fill={colour} style={{ filter: "brightness(.78)" }} />
    </svg>
  );
}

/** The companies that have pledged, on a row of gold runway chairs; empty chairs are reserved for whoever comes next. */
export default function FrontRow() {
  const m = useFashionCopy();
  const { data: seats = [] } = useFrontRow();
  const shown = seats.slice(0, 24);
  // always at least six chairs, always at least two free
  const free = Math.max(2, 6 - shown.length);
  return (
    <section aria-labelledby="fk-row" className="fk-row">
      <div className="fk-wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <FadeUp>
            <h2 id="fk-row" className="fk-h2">
              {m.row.title1} <span className="fk-serif">{m.row.title2}</span>
            </h2>
            <p className="fk-body mt-5">{m.row.body}</p>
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
          <li key={`free-${i}`} className="fk-seat">
            <a href="#pledge" className="fk-seat__card fk-seat__card--free">
              <strong className="fk-serif">{m.row.reserved}</strong>
              <span>{m.row.forYou}</span>
            </a>
            <Chair colour={CHAIRS[(shown.length + i) % CHAIRS.length]} />
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="fk-row__floor" />
    </section>
  );
}
