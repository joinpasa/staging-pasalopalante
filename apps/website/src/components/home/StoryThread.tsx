import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import Ribbon3D from "@/components/brand/Ribbon3D";
import { useRibbon3D } from "@/components/brand/Ribbon3DLayer";
import { centreline, loop, openLoop, pt, type Anchor, type LoopMark } from "@/lib/ribbon";
import StoryRibbon, { type StoryAnchor, type StoryRibbonHandle, type StoryRibbonProps } from "./StoryRibbon";
import "./home-golive.css";

/*
 * The story's ribbon on a computer: the ribbon agent's real 3D ribbon (three.js, components/brand/Ribbon3D.tsx; API in
 * D:/PKF/redesign-shots/ribbon3d-API.md), with the flat StoryRibbon underneath as its stand-in.
 *
 * Same handle as StoryRibbon (`setKeys(u0, u1)`), so the story's timeline doesn't know which one it is driving. Both
 * draw the same stretch: the 3D ribbon takes it as a `[tail, head]` progress range, the flat one as arc lengths, and
 * both taper each moving end over one tip length, so the tail can be pulled through the loop with no swap or fade.
 *
 * The flat ribbon shows until the 3D canvas is live (three.js loads lazily) and again if it ever goes (no WebGL, a
 * lost context, a low-powered device, reduced motion), so there is always exactly one ribbon on screen, never none
 * and never two.
 */

type Geo3D = {
  w: number;
  h: number;
  lib: Anchor[];
  wmax: number;
  loopA: number;
  loopB: number;
  keys: number[];
  total: number;
  head: number;
};

function build3D(anchors: StoryAnchor[], w: number, h: number, wmax: number, loopR: number): Geo3D | null {
  if (w < 2 || h < 2 || anchors.length < 2) return null;
  const lib: Anchor[] = anchors.map((a) => (a.loop ? loop(a.x * w, a.y * h) : pt(a.x * w, a.y * h)));
  // the same centre line the 3D strip is built on (lib/ribbon3d/geometry.ts: openLoop, then centreline)
  const { loopA, loopB } = openLoop(wmax, loopR * 0.27, loopR);
  const marks: LoopMark[] = [];
  const pts = centreline(lib, loopA, loopB, marks);
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = acc[acc.length - 1] || 1;
  const keys: number[] = [0];
  let from = 0;
  let m = 0;
  lib.slice(1).forEach((a) => {
    if (a.kind === "loop" && marks[m]) {
      keys.push(acc[marks[m].start], acc[marks[m].start + marks[m].n]);
      from = marks[m].start + marks[m].n;
      m++;
      return;
    }
    let best = from;
    for (let i = from; i < pts.length; i++) {
      if (Math.hypot(pts[i][0] - a.x, pts[i][1] - a.y) < Math.hypot(pts[best][0] - a.x, pts[best][1] - a.y)) best = i;
    }
    keys.push(acc[best]);
    from = best;
  });
  // the 3D head: its drawn length runs to progress x (length + head), with the head as long as a tip (scene.ts)
  const tip = Math.min(wmax * 3.4, total * 0.3);
  return { w, h, lib, wmax, loopA, loopB, keys, total, head: Math.max(tip, 40) };
}

const StoryThread = forwardRef<StoryRibbonHandle, StoryRibbonProps>(function StoryThread(props, ref) {
  const { anchors, px, loopR = 300, tone = "sun", className = "" } = props;
  const flatRef = useRef<StoryRibbonHandle>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const webgl = useRibbon3D("auto");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [live, setLive] = useState(false);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const show = useCallback((p: [number, number]) => setProgress((o) => (o[0] === p[0] && o[1] === p[1] ? o : p)), []);
  const keyed = useRef<[number, number]>([0, 0]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const val = (v: StoryRibbonProps["px"] | undefined, fallback: number) =>
    v === undefined ? fallback : typeof v === "function" ? (size ? v(size.w, size.h) : fallback) : v;
  const wmax = Math.round(val(px, 60));
  const radius = Math.round(val(loopR, 300));
  const key = JSON.stringify(anchors);
  const g = useMemo(
    () => (webgl && size ? build3D(anchors, size.w, size.h, wmax, radius) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [webgl, key, size?.w, size?.h, wmax, radius],
  );

  // look B (RIBBON_LOOK in lib/ribbon.ts; ignored in look A): two visible twists, one on the run in to the loop and one
  // on the way out, so the loop shows the ribbon's deeper reverse face (keys: 1 low left, 2 loop starts, 3 loop ends,
  // 4 off the right edge)
  const satin = useMemo(() => {
    if (!g || g.keys.length < 5) return undefined;
    const k = g.keys;
    return { twists: [(k[1] + 0.55 * (k[2] - k[1])) / g.total, (k[3] + 0.32 * (k[4] - k[3])) / g.total], twistLength: 2.6 };
  }, [g]);

  // the 3D range for a stretch of arc length [s0, s1]: the head reaches s1 at progress s1 / (length + head), and the
  // tail sits at progress x (length + head) - head, so it reaches s0 at (s0 + head) / (length + head) (scene.ts)
  const rangeOf = useCallback(
    (s0: number, s1: number): [number, number] => {
      if (!g) return [0, 0];
      const span = g.total + g.head;
      const clamp = (v: number) => Math.max(0, Math.min(1, v));
      const head = clamp(s1 / span);
      return [s0 <= 0 ? 0 : Math.min(head, clamp((s0 + g.head) / span)), head];
    },
    [g],
  );
  const arcAt = useCallback(
    (u: number) => {
      if (!g) return 0;
      const k = g.keys;
      const c = Math.max(0, Math.min(k.length - 1, u));
      const i = Math.min(k.length - 2, Math.floor(c));
      return k[i] + (k[i + 1] - k[i]) * (c - i);
    },
    [g],
  );

  useImperativeHandle(
    ref,
    () => ({
      set: (a, b) => {
        flatRef.current?.set(a, b);
        const t = g?.total ?? 0;
        show(rangeOf(Math.max(0, a) * t, Math.min(1, b) * t));
      },
      setKeys: (u0, u1) => {
        keyed.current = [u0, u1];
        flatRef.current?.setKeys(u0, u1);
        show(rangeOf(arcAt(u0), arcAt(u1)));
      },
    }),
    [g, rangeOf, arcAt, show],
  );
  // a new layout: put the stretch back where the story last asked for it
  useEffect(() => show(rangeOf(arcAt(keyed.current[0]), arcAt(keyed.current[1]))), [rangeOf, arcAt, show]);

  // is the 3D canvas live? (the 3D layer shows its canvas only once it has drawn, and hides it when it lets go)
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !g) return;
    let mo: MutationObserver | null = null;
    const watch = () => {
      const canvas = box.querySelector<HTMLCanvasElement>('canvas[data-ribbon="webgl"]');
      if (!canvas) return false;
      const check = () => setLive(canvas.style.visibility === "visible");
      check();
      mo?.disconnect();
      mo = new MutationObserver(check);
      mo.observe(canvas, { attributes: true, attributeFilter: ["style"] });
      return true;
    };
    if (!watch()) {
      const wait = new MutationObserver(() => watch() && wait.disconnect());
      wait.observe(box, { childList: true, subtree: true });
      return () => {
        wait.disconnect();
        mo?.disconnect();
      };
    }
    return () => mo?.disconnect();
  }, [g]);

  return (
    <div ref={boxRef} className={`pointer-events-none ${className}`} aria-hidden="true">
      <StoryRibbon ref={flatRef} {...props} className={`absolute inset-0 ${live ? "invisible" : ""}`} />
      {g && (
        <div className="story-3d absolute inset-0">
          <Ribbon3D
            anchors={g.lib}
            width={g.w}
            height={g.h}
            preserveAspectRatio="none"
            px={g.wmax}
            pxSmall={g.wmax}
            wmax={g.wmax}
            wmin={g.wmax * 0.84}
            tip={g.wmax * 3.4}
            loopA={g.loopA}
            loopB={g.loopB}
            tone={tone}
            progress={progress}
            satin={satin}
            className="absolute inset-0 h-full w-full"
          />
        </div>
      )}
    </div>
  );
});

export default StoryThread;
