import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { animate, useReducedMotion, useScroll } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import { PHOTOS } from "./config";
import { useFashionCopy } from "./copy";

/*
 * Two fabrics, one zip: LA Fashion Closet's black on the left, Kindness Forward's magenta on the right, joined down
 * the middle. Pulling the zip (drag, tap, Enter or the arrow keys) peels them apart on the photo of two models hand in
 * hand. It opens a little by itself as it comes up the screen, until someone takes hold of it. Everything is drawn in
 * one SVG whose paths are set straight on the elements, so a drag never waits for React.
 */
const REST = 0.1;
const STEPS = 30;

/** How far each fabric has peeled from the middle at height `y` (px), when the zip is `p` open on a w by h stage. */
function gap(y: number, p: number, w: number, h: number) {
  const foot = pullAt(p, h) + p * p * p * h * 0.9;
  const t = Math.max(0, 1 - y / foot);
  return Math.min(w / 2 - 14, Math.pow(p, 0.85) * w * 0.72 * Math.pow(t, 1.45) + Math.max(0, p - 0.86) * w * 1.1);
}
const pullAt = (p: number, h: number) => 64 + p * (h - 190);

export default function Zip() {
  const m = useFashionCopy();
  const reduce = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pull = useRef<HTMLButtonElement>(null);
  const sideL = useRef<HTMLDivElement>(null);
  const sideR = useRef<HTMLDivElement>(null);
  const p = useRef(REST);
  const taken = useRef(false);
  const drag = useRef<{ y: number; from: number; moved: boolean } | null>(null);
  const gliding = useRef<{ stop: () => void } | null>(null);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);

  const draw = useCallback(() => {
    const el = stage.current;
    const s = svg.current;
    if (!el || !s) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const cx = w / 2;
    const at = p.current;
    const l: string[] = [];
    const r: string[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const y = (h * i) / STEPS;
      const g = gap(y, at, w, h);
      l.push(`${(cx - g).toFixed(1)} ${y.toFixed(1)}`);
      r.push(`${(cx + g).toFixed(1)} ${y.toFixed(1)}`);
    }
    const edgeL = `M${l.join("L")}`;
    const edgeR = `M${r.join("L")}`;
    const set = (k: string, v: string) => s.querySelectorAll(`[data-z="${k}"]`).forEach((n) => n.setAttribute("d", v));
    set("L", `M0 0L${l.join("L")}L0 ${h}Z`);
    set("R", `M${w} 0L${r.join("L")}L${w} ${h}Z`);
    set("eL", edgeL);
    set("eR", edgeR);
    const top = (n: HTMLElement | null) => (n ? n.offsetTop : 0);
    if (sideL.current) sideL.current.style.transform = `translate3d(${-gap(top(sideL.current), at, w, h)}px,0,0)`;
    if (sideR.current) sideR.current.style.transform = `translate3d(${gap(top(sideR.current), at, w, h)}px,0,0)`;
    if (pull.current) pull.current.style.transform = `translate3d(-50%,${pullAt(at, h) - 22}px,0)`;
  }, []);

  const to = useCallback(
    (v: number) => {
      p.current = Math.min(1, Math.max(0, v));
      setOpen(p.current > 0.5);
      draw();
    },
    [draw],
  );

  useEffect(() => {
    draw();
    const ro = new ResizeObserver(draw);
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [draw]);

  // a taste of what is behind it, as it comes up the screen
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start 0.75", "start 0"] });
  useEffect(
    () =>
      scrollYProgress.on("change", (v) => {
        if (!taken.current && !reduce) to(REST + v * 0.3);
      }),
    [scrollYProgress, reduce, to],
  );

  const take = () => {
    if (!taken.current) trackEvent("fashion_zip");
    taken.current = true;
    setUsed(true);
  };
  const run = (v: number) => {
    take();
    if (reduce) return to(v);
    gliding.current?.stop();
    gliding.current = animate(p.current, v, { duration: 1.15, ease: [0.45, 0, 0.15, 1], onUpdate: to });
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    gliding.current?.stop();
    drag.current = { y: e.clientY, from: p.current, moved: false };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || !stage.current) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 5) d.moved = true;
    if (!d.moved) return;
    take();
    to(d.from + dy / (stage.current.clientHeight - 190));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    // a tap runs it all the way; a drag let go near either end finishes the job
    if (!d.moved) run(p.current > 0.5 ? REST : 1);
    else if (p.current > 0.72) run(1);
    else if (p.current < 0.16) run(REST);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") run(p.current > 0.5 ? REST : 1);
    else if (e.key === "ArrowDown") run(Math.min(1, p.current + 0.2));
    else if (e.key === "ArrowUp") run(Math.max(REST, p.current - 0.2));
    else return;
    e.preventDefault();
  };

  return (
    <div ref={stage} className="fk-zip">
      <img src={PHOTOS.hands} alt={m.fabric.photoAlt} loading="lazy" decoding="async" className="fk-zip__photo" />
      <svg ref={svg} aria-hidden="true" className="fk-zip__svg" preserveAspectRatio="none">
        <defs>
          <linearGradient id="fk-zl" x1="0" x2="1">
            {["#a50f46", "#d81b60", "#e8417f", "#d81b60", "#b01350", "#d81b60", "#ea4a86", "#cf185b"].map((c, i, a) => (
              <stop key={i} offset={i / (a.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
          <linearGradient id="fk-zr" x1="0" x2="1">
            {["#0c0d0f", "#211e1d", "#0c0d0f", "#2d2723", "#121113", "#0c0d0f", "#26221f", "#0c0d0f"].map((c, i, a) => (
              <stop key={i} offset={i / (a.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
          <clipPath id="fk-zcl"><path data-z="L" /></clipPath>
          <clipPath id="fk-zcr"><path data-z="R" /></clipPath>
        </defs>
        {[46, 30, 16].map((wide) => (
          <g key={wide} className="fk-zip__shade" strokeWidth={wide}>
            <path data-z="eL" />
            <path data-z="eR" />
          </g>
        ))}
        <g clipPath="url(#fk-zcl)">
          <path data-z="L" fill="url(#fk-zr)" />
          <path data-z="eL" className="fk-zip__tape" stroke="#2b2522" />
          <path data-z="eL" className="fk-zip__stitch" stroke="#d4a574" transform="translate(-27 0)" />
        </g>
        <g clipPath="url(#fk-zcr)">
          <path data-z="R" fill="url(#fk-zl)" />
          <path data-z="eR" className="fk-zip__tape" stroke="#8d0c3b" />
          <path data-z="eR" className="fk-zip__stitch" stroke="#f9b9d0" transform="translate(27 0)" />
        </g>
        <path data-z="eL" className="fk-zip__teeth" />
        <path data-z="eR" className="fk-zip__teeth fk-zip__teeth--r" />
      </svg>

      <p className="sr-only">
        {m.fabric.fashion1} {m.fabric.fashion2}. {m.fabric.kindness1} {m.fabric.kindness2}.
      </p>
      <div ref={sideL} aria-hidden="true" className="fk-zip__side fk-zip__side--l fk-serif">
        <span className="fk-gold">{m.fabric.fashion1}</span>
        <small>{m.fabric.fashion2}</small>
      </div>
      <div ref={sideR} aria-hidden="true" className="fk-zip__side fk-zip__side--r">
        <span>{m.fabric.kindness1}</span>
        <small>{m.fabric.kindness2}</small>
      </div>

      <button
        ref={pull}
        type="button"
        className="fk-zip__pull"
        aria-expanded={open}
        aria-label={open ? m.fabric.close : m.fabric.pull}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={key}
      >
        <svg viewBox="0 0 72 136" aria-hidden="true">
          <defs>
            <linearGradient id="fk-zp" x1="0" x2="1" y2="0.3">
              <stop offset="0" stopColor="#9c6b3c" />
              <stop offset="0.35" stopColor="#f7e2c2" />
              <stop offset="0.65" stopColor="#d4a574" />
              <stop offset="1" stopColor="#8f6033" />
            </linearGradient>
          </defs>
          <path d="M14 4h44l-8 40H22z" fill="url(#fk-zp)" />
          <path d="M29 22h14v26H29z" fill="none" stroke="#6f4a24" strokeWidth="4" />
          <path d="M26 44h20l6 70a16 16 0 0 1-32 0z" fill="url(#fk-zp)" />
          <path d="M36 120c-7-6-11-10-11-15a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 5-4 9-11 15z" fill="#0c0d0f" />
        </svg>
        <span className="fk-zip__hint" data-off={used || undefined}>
          {m.fabric.pull}
        </span>
      </button>
    </div>
  );
}
