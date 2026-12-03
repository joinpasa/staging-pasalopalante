import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useStartSoon } from "../ui";
import { layoutRipple, labelWidth, RING_COLORS, RIPPLE_C, RIPPLE_R0, RIPPLE_SIZE, type RippleDot } from "./rippleLayout";

interface Props {
  /** People per ring, ring 1 first (ring 1 = joined with your link or a hand-off). */
  rings: number[];
  initials: string;
  youLabel: string;
  ariaLabel: string;
  /** Smaller card version: bigger labels and dots so they read at half the size. */
  compact?: boolean;
  /** Ring to draw thicker and its branches in colour (hovering the legend). */
  activeRing?: number | null;
  /** How many sparks travel out at once. */
  sparks?: number;
  locale?: string;
  className?: string;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const HAIR = "#dcecf5";

/**
 * "My ripple": you in the middle and a ring of dots per generation of people reached.
 * The rings draw on, the dots travel out from the person who brought them, then it stays
 * calm and alive: a soft ripple leaves the centre now and then, and small sparks carry
 * kindness from you out along the branches. Everything holds still for reduced motion, and the
 * ambient motion stops while it's off screen.
 */
export default function RippleVisual({
  rings,
  initials,
  youLabel,
  ariaLabel,
  compact = false,
  activeRing = null,
  sparks = 1,
  locale = "en",
  className = "",
}: Props) {
  const reduce = useReducedMotion();
  const gradientId = `acc-you-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ref = useRef<SVGSVGElement>(null);
  const seen = useStartSoon(ref);
  const onScreen = useInView(ref, { amount: 0.05 });
  const labelFont = compact ? 26 : 17;
  const ringsKey = rings.join(",");
  const layout = useMemo(
    () => layoutRipple(rings, { labelFont, dotScale: compact ? 1.3 : 1 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ringsKey, labelFont, compact],
  );
  const animate = !reduce;
  const play = animate ? seen : true;
  const ringDelay = (k: number) => 0.3 + (k - 1) * 0.5;
  const introEnd = 0.3 + Math.max(layout.rings.length, 1) * 0.5 + 1.1;
  const empty = layout.rings.length === 0;
  const outerR = layout.rings.length ? layout.rings[layout.rings.length - 1].radius : 276;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${RIPPLE_SIZE} ${RIPPLE_SIZE}`}
      role="img"
      aria-label={ariaLabel}
      className={`block h-auto w-full select-none ${className}`}
      style={{ fontFamily: "inherit" }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fdb813" />
          <stop offset="1" stopColor="#f37023" />
        </linearGradient>
      </defs>

      {/* rings to come (dashed) */}
      {layout.ghostRadii.map((r, i) => (
        <motion.circle
          key={`ghost-${r}`}
          cx={RIPPLE_C}
          cy={RIPPLE_C}
          r={r}
          fill="none"
          stroke={empty ? RING_COLORS[i] ?? HAIR : HAIR}
          strokeWidth={empty ? 3 : 1.5}
          strokeDasharray={empty ? "2 12" : "3 9"}
          strokeLinecap="round"
          initial={animate ? { opacity: 0 } : false}
          animate={play ? { opacity: 1 } : { opacity: 0 }}
          transition={{ delay: ringDelay(layout.rings.length + 1 + i), duration: 0.6 }}
        />
      ))}

      {/* the rings */}
      {layout.rings.map((ring) => (
        <motion.circle
          key={`ring-${ring.ring}`}
          cx={RIPPLE_C}
          cy={RIPPLE_C}
          r={ring.radius}
          fill="none"
          stroke={ring.color}
          strokeWidth={activeRing === ring.ring ? (compact ? 6 : 4.5) : compact ? 3.5 : 2.5}
          transform={`rotate(-90 ${RIPPLE_C} ${RIPPLE_C})`}
          initial={animate ? { pathLength: 0 } : false}
          animate={play ? { pathLength: 1 } : { pathLength: 0 }}
          transition={{ delay: ringDelay(ring.ring), duration: 0.9, ease: EASE_OUT }}
          style={{ transition: "stroke 0.2s ease, stroke-width 0.2s ease" }}
        />
      ))}

      {/* ripples leaving the centre: they thin out as they spread, never fade to a tint */}
      {animate && seen && onScreen && (
        <>
          {[0, 1].map((i) => (
            <motion.circle
              key={`pulse-${i}`}
              cx={RIPPLE_C}
              cy={RIPPLE_C}
              fill="none"
              stroke="#00a3e0"
              initial={{ r: RIPPLE_R0, strokeWidth: 0 }}
              animate={{ r: [RIPPLE_R0, outerR + 16], strokeWidth: [3, 0] }}
              transition={{
                duration: 5.2,
                ease: "easeOut",
                repeat: Infinity,
                repeatDelay: 0.6,
                delay: (empty ? 0.6 : introEnd) + i * 2.9,
              }}
            />
          ))}
        </>
      )}

      {/* branches */}
      {layout.dots.map((d) => (
        <motion.path
          key={`line-${d.key}`}
          d={`M ${d.px} ${d.py} Q ${d.qx} ${d.qy} ${d.x} ${d.y}`}
          fill="none"
          stroke={activeRing === d.ring ? d.color : HAIR}
          strokeWidth={d.ring === 1 ? 1.75 : 1.25}
          strokeLinecap="round"
          initial={animate ? { pathLength: 0 } : false}
          animate={play ? { pathLength: 1 } : { pathLength: 0 }}
          transition={{ delay: ringDelay(d.ring) + 0.2 + stagger(d, layout) * 0.6, duration: 0.55, ease: EASE_OUT }}
          style={{ transition: "stroke 0.2s ease" }}
        />
      ))}

      {/* empty: one dashed seat waiting on the first ring */}
      {empty && <EmptySeat animate={animate} play={play} />}

      {/* people */}
      {layout.dots.map((d) => (
        <motion.circle
          key={`dot-${d.key}`}
          fill={d.color}
          stroke="#fff"
          strokeWidth={1.5}
          initial={animate ? { cx: d.px, cy: d.py, r: 0 } : false}
          animate={play ? { cx: d.x, cy: d.y, r: d.r } : { cx: d.px, cy: d.py, r: 0 }}
          transition={{ delay: ringDelay(d.ring) + 0.35 + stagger(d, layout) * 0.7, duration: 0.6, ease: EASE_OUT }}
        />
      ))}

      {/* sparks carrying kindness outwards along the branches, a few at a time */}
      {animate &&
        seen &&
        onScreen &&
        layout.chains.length > 0 &&
        Array.from({ length: Math.min(sparks, layout.chains.length) }, (_, k) => (
          <Spark
            key={`spark-${k}`}
            chains={layout.chains}
            dots={layout.dots}
            first={Math.floor((k * layout.chains.length) / Math.min(sparks, layout.chains.length))}
            stride={k % 2 === 0 ? 1 : -1}
            startDelay={introEnd + 0.4 + k * 0.9}
          />
        ))}

      {/* ring labels */}
      {layout.rings.map((ring) => {
        const text = ring.count.toLocaleString(locale);
        const w = labelWidth(text, labelFont);
        const h = labelFont * 1.75;
        return (
          <motion.g
            key={`label-${ring.ring}`}
            initial={animate ? { opacity: 0, y: 6 } : false}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            transition={{ delay: ringDelay(ring.ring) + 0.6, duration: 0.45, ease: EASE_OUT }}
          >
            <rect
              x={RIPPLE_C - w / 2}
              y={ring.labelY - h / 2}
              width={w}
              height={h}
              rx={2}
              fill={ring.color}
              stroke={activeRing === ring.ring ? "#0e234b" : "#fff"}
              strokeWidth={compact ? 4 : 3}
              style={{ transition: "stroke 0.2s ease" }}
            />
            <text
              x={RIPPLE_C}
              y={ring.labelY + labelFont * 0.36}
              textAnchor="middle"
              fontSize={labelFont}
              fontWeight={850}
              fill={ring.ring === 3 || ring.ring === 5 ? "#fff" : "#0e234b"}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {text}
            </text>
          </motion.g>
        );
      })}

      {/* you */}
      <motion.g
        initial={animate ? { scale: 0.6, opacity: 0 } : false}
        animate={play ? { scale: 1, opacity: 1 } : { scale: 0.6, opacity: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
      >
        <circle cx={RIPPLE_C} cy={RIPPLE_C} r={RIPPLE_R0} fill={`url(#${gradientId})`} stroke="#fff" strokeWidth={4} />
        <text
          x={RIPPLE_C}
          y={RIPPLE_C + (compact ? 4 : 2)}
          textAnchor="middle"
          fontSize={compact ? 30 : 26}
          fontWeight={800}
          fill="#0e234b"
          letterSpacing="-0.02em"
        >
          {initials}
        </text>
        <text
          x={RIPPLE_C}
          y={RIPPLE_C + (compact ? 28 : 22)}
          textAnchor="middle"
          fontSize={compact ? 16 : 12}
          fontWeight={700}
          fill="#0e234b"
        >
          {youLabel}
        </text>
      </motion.g>
    </svg>
  );
}

/** 0..1 position of a dot within its ring, so a ring fills in one sweep. */
function stagger(d: RippleDot, layout: { rings: { ring: number; shown: number }[] }) {
  const shown = layout.rings[d.ring - 1]?.shown ?? 1;
  return shown > 1 ? d.order / (shown - 1) : 0;
}

function EmptySeat({ animate, play }: { animate: boolean; play: boolean }) {
  const a = -Math.PI / 5;
  const r = 46 + (276 - 46) / 3;
  const x = RIPPLE_C + r * Math.cos(a);
  const y = RIPPLE_C + r * Math.sin(a);
  const ex = RIPPLE_C + (RIPPLE_R0 + 6) * Math.cos(a);
  const ey = RIPPLE_C + (RIPPLE_R0 + 6) * Math.sin(a);
  return (
    <motion.g
      initial={animate ? { opacity: 0 } : false}
      animate={play ? { opacity: 1 } : { opacity: 0 }}
      transition={{ delay: 0.9, duration: 0.5 }}
    >
      <line x1={ex} y1={ey} x2={x} y2={y} stroke="#0e234b" strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx={x} cy={y} r={22} fill="#00a3e0" stroke="#fff" strokeWidth={4} />
      <path d={`M ${x - 8} ${y} H ${x + 8} M ${x} ${y - 8} V ${y + 8}`} stroke="#0e234b" strokeWidth={3.5} strokeLinecap="round" />
    </motion.g>
  );
}

/** Points along a branch chain (you → ring 1 → ring 2 …), following each curve. */
function chainPoints(chain: number[], dots: RippleDot[]) {
  const xs: number[] = [RIPPLE_C];
  const ys: number[] = [RIPPLE_C];
  for (const j of chain) {
    const d = dots[j];
    for (const t of [0.34, 0.67, 1]) {
      const u = 1 - t;
      xs.push(u * u * d.px + 2 * u * t * d.qx + t * t * d.x);
      ys.push(u * u * d.py + 2 * u * t * d.qy + t * t * d.y);
    }
  }
  return { xs, ys };
}

function Spark({
  chains,
  dots,
  startDelay,
  first = 0,
  stride = 1,
}: {
  chains: number[][];
  dots: RippleDot[];
  startDelay: number;
  first?: number;
  stride?: number;
}) {
  const [n, setN] = useState(0);
  const [started, setStarted] = useState(false);
  const next = useRef<number | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setStarted(true), startDelay * 1000);
    return () => {
      window.clearTimeout(t);
      if (next.current) window.clearTimeout(next.current);
    };
  }, [startDelay]);
  if (!started) return null;
  const len = chains.length;
  const chain = chains[(((first + n * stride * 7) % len) + len) % len];
  const { xs, ys } = chainPoints(chain, dots);
  const end = dots[chain[chain.length - 1]];
  const duration = 0.5 + chain.length * 0.55;
  return (
    <g key={n}>
      <motion.circle
        r={5}
        fill="#fdb813"
        stroke="#0e234b"
        strokeWidth={1.5}
        initial={{ cx: RIPPLE_C, cy: RIPPLE_C, scale: 0 }}
        animate={{ cx: xs, cy: ys, scale: [0, 1, 1, 0] }}
        transition={{
          cx: { duration, ease: "easeInOut" },
          cy: { duration, ease: "easeInOut" },
          scale: { duration, times: [0, 0.12, 0.9, 1] },
        }}
        onAnimationComplete={() => {
          if (next.current) return;
          next.current = window.setTimeout(() => {
            next.current = null;
            setN((v) => v + 1);
          }, 1400);
        }}
      />
      <motion.circle
        cx={end.x}
        cy={end.y}
        fill="none"
        stroke={end.color}
        initial={{ r: end.r, strokeWidth: 0 }}
        animate={{ r: [end.r, end.r + 14], strokeWidth: [2.5, 0] }}
        transition={{ delay: duration * 0.92, duration: 0.9, ease: "easeOut" }}
      />
    </g>
  );
}
