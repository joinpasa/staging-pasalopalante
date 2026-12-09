import { useCallback, useLayoutEffect, useRef, useState } from "react";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { pt, type Anchor } from "@/lib/ribbon";
import type { RibbonTone } from "@/lib/ribbon";
import { FadeUp, RiseHeadline } from "@/components/home/motion";

/**
 * Three steps strung on one ribbon: the number squares sit on the ribbon like beads. The ribbon's path is measured
 * from the squares themselves, so it runs through them in a row on wide screens and down the left edge on phones.
 * It draws once, tip to tip, when the steps come into view.
 */
export default function StepsRibbon({
  kicker,
  line1,
  line2,
  steps,
  tone,
  accent,
}: {
  kicker: string;
  line1: string;
  line2: string;
  steps: [string, string][];
  tone: RibbonTone;
  accent: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const badgeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [anchors, setAnchors] = useState<Anchor[] | null>(null);
  const [key, setKey] = useState("");

  const measure = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const b = box.getBoundingClientRect();
    if (b.width === 0) return;
    const pts = badgeRefs.current.filter(Boolean).map((el) => {
      const r = el!.getBoundingClientRect();
      return { x: (r.left + r.width / 2 - b.left) / b.width, y: (r.top + r.height / 2 - b.top) / b.height };
    });
    if (pts.length < 2) return;
    const row = Math.abs(pts[0].y - pts[pts.length - 1].y) < 0.05;
    let list: Anchor[];
    if (row) {
      // in a row: in from the left edge, through each square with a gentle swell between, out to the right
      const y = pts[0].y;
      list = [pt(-0.04, y + 0.16)];
      pts.forEach((p, i) => {
        list.push(pt(p.x, p.y));
        const next = pts[i + 1];
        if (next) list.push(pt((p.x + next.x) / 2, y + (i % 2 === 0 ? -0.12 : 0.12)));
      });
      list.push(pt(1.04, y - 0.16));
    } else {
      // stacked: down through each square, swinging a little to the right between them (in px, so the ribbon
      // stays in the gutter beside the words at every width). The points run downward ("v"): level ones would
      // hook at every square, which tears the 3D ribbon.
      const sw = 16 / b.width;
      list = [pt(pts[0].x, -0.04, "v")];
      pts.forEach((p, i) => {
        list.push(pt(p.x, p.y, "v"));
        const next = pts[i + 1];
        if (next) list.push(pt(p.x + sw, (p.y + next.y) / 2, "v"));
      });
      list.push(pt(pts[pts.length - 1].x + sw, 1.04, "v"));
    }
    setAnchors(list);
    setKey(`${row ? "r" : "c"}-${Math.round(b.width)}-${Math.round(b.height)}`);
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <section className="relative overflow-hidden bg-white py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker" style={{ color: accent === "#fdb813" ? "#0e234b" : accent }}>
            {kicker}
          </p>
        </FadeUp>
        <RiseHeadline
          className="display-lg mt-5 text-pkf-navy"
          lines={[
            { className: "hl-light", segs: [{ text: line1 }] },
            { className: "hl-heavy", segs: [{ text: line2 }] },
          ]}
        />

        <div ref={boxRef} className="relative mt-14 md:mt-20">
          {anchors && (
            <SectionRibbon
              key={key}
              anchors={anchors}
              tone={tone}
              wmin={48}
              wmax={64}
              tip={160}
              minScale={0.7}
              px={56}
              pxSmall={36}
              duration={2.2}
              delay={0.2}
            />
          )}
          <ol className="relative grid grid-cols-1 gap-12 sm:gap-14 lg:grid-cols-3 lg:gap-10">
            {steps.map(([title, body], i) => (
              <li key={title} className="relative ps-[4.5rem] sm:ps-24 lg:ps-0">
                <span
                  ref={(el) => (badgeRefs.current[i] = el)}
                  className="absolute start-0 top-0 flex h-14 w-14 items-center justify-center rounded-[4px] bg-pkf-navy text-2xl font-850 text-white shadow-[0_16px_30px_-16px_rgba(14,35,75,0.7)] sm:h-16 sm:w-16 sm:text-3xl lg:relative lg:h-20 lg:w-20 lg:text-4xl"
                >
                  {i + 1}
                </span>
                <div className="lg:mt-24">
                  <h3 className="text-[1.4rem] font-850 leading-tight text-pkf-navy sm:text-2xl lg:text-[1.75rem]">{title}</h3>
                  <p className="mt-3 max-w-[38ch] text-[1.05rem] font-medium leading-relaxed text-pkf-navy">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
