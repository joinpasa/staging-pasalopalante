import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Check } from "lucide-react";
import { RIBBON_GRADIENTS, centreline, pt, type Pt, type RibbonTone } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";

/**
 * The pledge flow's progress bar is a brand ribbon that grows along one gentle wave. Each finished step pulls the
 * ribbon on (a spring), tapered at both ends like the ribbons in the posts, and one glint runs along the new part.
 * The numbers sit on the ribbon like beads: the current one tips and grows, finished ones show a tick and can be
 * clicked to go back, and a dashed line shows the way still to go.
 */
export default function ProgressRibbon({
  step,
  labels,
  onJump,
  tone = "sun",
  ariaLabel,
}: {
  /** 0-based current step */
  step: number;
  labels: string[];
  /** go back to a finished step */
  onJump?: (i: number) => void;
  tone?: RibbonTone;
  ariaLabel?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setW(Math.round(el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = labels.length;
  const small = w > 0 && w < 520;
  const wmax = small ? 24 : 32;
  const wmin = small ? 19 : 25;
  const tip = small ? 56 : 84;
  const h = small ? 58 : 72;
  const pad = 2;

  // one gentle wave across the width, with running lengths
  const path = useMemo(() => {
    if (!w) return null;
    const pts = centreline([
      pt(pad + wmax * 0.5, h * 0.58),
      pt(w * 0.26, h * 0.36),
      pt(w * 0.55, h * 0.62),
      pt(w * 0.82, h * 0.4),
      pt(w - pad, h * 0.52),
    ]);
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, acc, total: acc[acc.length - 1] || 1 };
  }, [w, h]);

  // the ribbon runs a little past the step it has reached, so the number sits on it
  const target = Math.min(1, (step + 0.5) / n + 0.55 / n);
  const spring = useSpring(reduce ? target : 0, { stiffness: 60, damping: 17, mass: 0.9 });
  useEffect(() => {
    if (reduce) spring.jump(target);
    else spring.set(target);
  }, [target, reduce, spring]);

  const outline = (f: number) => {
    if (!path || f <= 0.002) return "M 0 0";
    const { pts, acc, total } = path;
    const L = f * total;
    // a round start like a bar and one short tip at the leading end, so even the first step reads as a thick
    // ribbon being pulled along and not as a leaf
    const tipEnd = Math.min(tip * 0.5, L * 0.12);
    const left: Pt[] = [];
    const right: Pt[] = [];
    for (let i = 0; i < pts.length && acc[i] <= L; i++) {
      const p = pts[Math.max(0, i - 1)];
      const q = pts[Math.min(pts.length - 1, i + 1)];
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const ln = Math.hypot(dx, dy) || 1;
      const nx = -dy / ln;
      const ny = dx / ln;
      const s = acc[i];
      // one gentle swell over the whole bar (by the full length, so a short ribbon stays even)
      const width = wmin + (wmax - wmin) * Math.sin((Math.PI * s) / total) ** 2;
      const taper = Math.max(0.06, Math.min(1, (L - s) / tipEnd)) ** 0.6;
      const hw = (width / 2) * taper;
      left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
      right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
    }
    if (left.length < 2) return "M 0 0";
    // the round cap at the start
    const [cx, cy] = pts[0];
    const tx0 = pts[1][0] - cx;
    const ty0 = pts[1][1] - cy;
    const tl = Math.hypot(tx0, ty0) || 1;
    const tx = tx0 / tl;
    const ty = ty0 / tl;
    const r = Math.hypot(left[0][0] - cx, left[0][1] - cy);
    const cap: Pt[] = [];
    for (let k = 1; k < 12; k++) {
      const a = (Math.PI * k) / 12;
      // from the right edge, round the back, to the left edge
      cap.push([cx + ty * r * Math.cos(a) - tx * r * Math.sin(a), cy - tx * r * Math.cos(a) - ty * r * Math.sin(a)]);
    }
    const fx = (v: number) => v.toFixed(1);
    return "M " + left.concat(right.reverse(), cap).map(([x, y]) => `${fx(x)} ${fx(y)}`).join(" L ") + " Z";
  };
  const d = useTransform(spring, (v) => outline(v));
  const [c0, c1] = RIBBON_GRADIENTS[tone];
  const at = (i: number) => ((i + 0.5) / n) * w;
  // the height of the centre line at x, so each number sits on the ribbon
  const yAt = (x: number) => {
    if (!path) return h / 2;
    const { pts } = path;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] >= x) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        return y0 + ((y1 - y0) * (x - x0)) / Math.max(0.001, x1 - x0);
      }
    }
    return pts[pts.length - 1][1];
  };
  const centreD = path ? "M " + path.pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ") : "";

  return (
    <div className="act-progress" role="group" aria-label={ariaLabel}>
      <div ref={boxRef} className="relative w-full" style={{ height: h }}>
        {path && (
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
            <defs>
              <linearGradient id={`pg${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
                <stop offset="0" stopColor={c0} />
                <stop offset="1" stopColor={c1} />
              </linearGradient>
              {!reduce && (
                <motion.linearGradient
                  key={step}
                  id={`pl${uid}`}
                  gradientUnits="userSpaceOnUse"
                  y1="0"
                  y2="0"
                  initial={{ x1: (step / n) * w - 160, x2: (step / n) * w - 40 }}
                  animate={{ x1: target * w + 20, x2: target * w + 140 }}
                  transition={{ duration: 1.2, delay: 0.3, ease: EASE }}
                >
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#fff" stopOpacity="0.6" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </motion.linearGradient>
              )}
            </defs>
            {/* the way still to go */}
            <path d={centreD} fill="none" stroke="#0e234b" strokeOpacity="0.3" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
            <motion.path d={d} fill={`url(#pg${uid})`} />
            {!reduce && <motion.path d={d} fill={`url(#pl${uid})`} />}
          </svg>
        )}
        {w > 0 &&
          labels.map((_, i) => {
            const reached = i <= step;
            const done = i < step;
            const current = i === step;
            const x = at(i);
            return (
              <motion.span
                key={i}
                aria-hidden="true"
                className={`act-progress__num ${reached ? "is-reached" : ""} ${current ? "is-current" : ""}`}
                style={{ left: x, top: yAt(x) }}
                initial={false}
                animate={
                  reduce
                    ? { scale: current ? 1.12 : 1, rotate: current ? -6 : 0 }
                    : current
                      ? { scale: [1, 1.35, 1.12], rotate: [0, -10, -6] }
                      : { scale: 1, rotate: 0 }
                }
                transition={{ duration: 0.6, delay: current ? 0.35 : 0, ease: EASE }}
              >
                {done ? <Check size={small ? 15 : 18} strokeWidth={3.6} /> : i + 1}
              </motion.span>
            );
          })}
      </div>
      <ol className="act-progress__labels" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {labels.map((label, i) => {
          const done = i < step;
          return (
            <li key={label} aria-current={i === step ? "step" : undefined} className={i <= step ? "is-reached" : ""}>
              {done && onJump ? (
                <button type="button" onClick={() => onJump(i)} className="act-progress__jump">
                  {label}
                </button>
              ) : (
                <span>{label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
