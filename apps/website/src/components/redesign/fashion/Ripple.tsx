import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { FadeUp } from "@/components/home/motion";
import { useFashionCopy } from "./copy";
import { pillarName } from "./label";
import { PillarIcon } from "./PillarIcon";

const CLOTHS = [
  { cloth: "#d81b60", ink: "#ffffff" },
  { cloth: "#00a3e0", ink: "#0e234b" },
  { cloth: "#fdb813", ink: "#0e234b" },
  { cloth: "#f37023", ink: "#0e234b" },
];

/*
 * What the four pillars do to a person, as four swatches of satin: I matter, I belong, I have possibilities, I can
 * become someone else's possibility. They open one after another as they come into view, then stay with whichever the
 * visitor touches.
 */
export default function Ripple() {
  const m = useFashionCopy();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.45, once: true });
  const reduce = useReducedMotion();
  const touched = useRef(false);
  const [open, setOpen] = useState(0);

  useEffect(() => {
    if (!seen || reduce) return;
    let k = 0;
    const t = window.setInterval(() => {
      k += 1;
      if (touched.current || k > 3) return window.clearInterval(t);
      setOpen(k);
    }, 1500);
    return () => window.clearInterval(t);
  }, [seen, reduce]);

  const take = (i: number) => {
    touched.current = true;
    setOpen(i);
  };

  return (
    <section aria-labelledby="fk-ripple" className="fk-ripple">
      <div className="fk-wrap">
        <FadeUp>
          <h2 id="fk-ripple" className="fk-h2">
            {m.ripple.title1} <span className="fk-serif">{m.ripple.title2}</span>
          </h2>
          <p className="fk-body mt-5">{m.ripple.body}</p>
        </FadeUp>
      </div>
      <div ref={ref} className="fk-swatches">
        {m.pillars.list.map((p, i) => (
          <button
            key={p.need}
            type="button"
            className="fk-swatch"
            aria-pressed={open === i}
            onClick={() => take(i)}
            // only a mouse that really moved: scrolling the page under it counts as entering too
            onPointerMove={(e) => e.pointerType === "mouse" && open !== i && (e.movementX || e.movementY) && take(i)}
            style={{ ["--cloth" as string]: CLOTHS[i].cloth, color: CLOTHS[i].ink } as CSSProperties}
          >
            <span className="fk-swatch__name">
              <PillarIcon i={i} size={36} />
              {pillarName(p)}
            </span>
            <span key={open === i ? "open" : "shut"} className="fk-swatch__feel fk-serif">
              {p.feel}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
