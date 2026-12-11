import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { useCloset } from "./closet";
import { KF_LOGO_COLOUR, LAFC_LOGO, LAFC_LOGO_SIZE } from "./config";
import { useFashionCopy } from "./copy";
import { careLines } from "./label";

const BIG = 54;

/*
 * The woven label that fills in as someone types. It hangs from a fold of satin and swings a little with the scroll;
 * once they have pledged, it is stitched down all the way round.
 */
export default function CareLabel({ name, count, sewn }: { name: string; count: number; sewn: boolean }) {
  const m = useFashionCopy();
  const lines = careLines(m, useCloset());
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const speed = useVelocity(scrollY);
  const lean = useTransform(speed, [-2200, 2200], [4.5, -4.5]);
  const rotate = useSpring(lean, { stiffness: 60, damping: 7, mass: 0.7 });
  const shown = name.trim() || m.label.yours;

  // the name is set as large as fits: start big, step down until it is no more than two lines
  const nameRef = useRef<HTMLParagraphElement>(null);
  const [size, setSize] = useState(BIG);
  useLayoutEffect(() => {
    const el = nameRef.current;
    if (!el) return;
    let s = BIG;
    for (; s > 24; s -= 2) {
      el.style.fontSize = `${s}px`;
      if (el.scrollHeight <= s * 2.1 && el.scrollWidth <= el.clientWidth + 1) break;
    }
    setSize(s);
  }, [shown]);

  return (
    <div className="fk-cloth">
      <motion.div className="fk-care" style={reduce ? undefined : { rotate }} data-sewn={sewn || undefined}>
        <span aria-hidden="true" className="fk-care__stitch" />
        <img src={KF_LOGO_COLOUR} alt="Kindness Forward" width={1098} height={320} className="fk-care__logo" />
        <p className="fk-care__by">{m.label.by}</p>
        <div className="fk-care__box">
          <p ref={nameRef} className={`fk-care__name fk-serif ${name.trim() ? "" : "opacity-40"}`} style={{ fontSize: size }}>
            {shown}
          </p>
        </div>
        <p className="fk-care__n tabular">{count.toLocaleString(m.locale)}</p>
        <p className="fk-care__acts">{count === 1 ? m.label.act : m.label.acts}</p>
        <ul className="fk-care__list">
          {lines.map((line) => (
            <li key={line.text}>
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d={line.path} />
              </svg>
              {line.text}
            </li>
          ))}
        </ul>
        <p className="fk-care__foot fk-serif">{m.label.foot}</p>
        <div className="fk-care__la">
          <p className="fk-care__with">{m.label.with}</p>
          <img src={LAFC_LOGO} alt="LA Fashion Closet" {...LAFC_LOGO_SIZE} loading="lazy" />
        </div>
      </motion.div>
    </div>
  );
}
