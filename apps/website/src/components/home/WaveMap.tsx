import { useCallback, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useInView } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import LiveGlobe from "./LiveGlobe";
import LatestPledges, { type GlobePulse } from "./LatestPledges";
import RollingNumber from "@/components/brand/RollingNumber";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { useRibbon3D } from "@/components/brand/Ribbon3DLayer";
import { loop, pt, ribbonLook } from "@/lib/ribbon";
import { normalizeCountry } from "@/lib/countryNames";
import { useHomeCopy } from "./copy";
import { useCountryCounts } from "./data";
import { FadeUp, FieldWipe, Magnetic, RiseHeadline, useScrubEach } from "./motion";
import { ThreadPiece } from "./thread";

/**
 * "The wave is spreading" (#wave): a full gold field with the live 3D globe bleeding off the right edge. Every
 * country with pledges or shared acts (the same live read as /map) is gold on the globe, Puerto Rico is magenta,
 * and ribbons arc out from it. The globe (three.js) only loads when the section comes near.
 *
 * 9 Dec 2026: along the foot, the latest individual pledges (first name and country), and each one's country lights
 * up on the globe in turn (LatestPledges drives it; LiveGlobe is the homepage copy of the globe with that pulse).
 */
/*
 * The ribbon round the globe (wide screens): a tilted ring that starts with a tapered tip low on the left, sweeps across
 * the front of the globe's lower half, runs off the right edge, comes back behind the globe and ends with its tail just
 * past the globe's left edge, a ribbon tied once round the world. In box fractions of the square globe box: the globe
 * is the sphere the globe's camera shows (radius 0.381 of the box). The ring's sides clear the globe, so it changes
 * from in front to behind off the globe (no seam). It draws with the scroll once the globe has settled in.
 */
const GLOBE = { cx: 0.5, cy: 0.5, r: 0.381 };
const RING_Y = GLOBE.cy + 0.15 * GLOBE.r;
const RING = [pt(-0.1, RING_Y + 0.6 * GLOBE.r), loop(GLOBE.cx, RING_Y, 0.324, 0.75)];
const RING_FRONT = [{ x: -1, y: RING_Y, w: 3, h: 2 }];
const ringProps = {
  anchors: RING,
  tone: "sky" as const,
  reverse: true,
  wmin: 54,
  wmax: 62,
  tip: 200,
  loopA: 169,
  loopB: 705,
  base: 1000,
  minScale: 0.5,
  px: 62,
  scrub: true,
  scrubStart: "top 15%",
  scrubEnd: "top -30%",
};

// look B (RIBBON_LOOK in lib/ribbon.ts): the ring is a real ring round the globe, a little wider than it and tilted, so
// its front half crosses the globe's lower half and its back half goes behind it; it turns slowly about its own axis,
// with one twist that travels round (the anchors above still draw the flat fallback)
const RING_B = { cx: GLOBE.cx, cy: GLOBE.cy, r: GLOBE.r };
const RING_B_SATIN = { twists: [0.5] };

export default function WaveMap() {
  const { lang } = useLanguage();
  const c = useHomeCopy().map;
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });
  const onScreen = useInView(ref);
  const [pulse, setPulse] = useState<GlobePulse | null>(null);
  const ring3D = useRibbon3D();
  const [look] = useState(ribbonLook);
  // flat pair underneath until the 3D ring is drawn (see WrappedPhoto)
  const [ringLive, setRingLive] = useState(false);
  const ringFlat = ringLive ? { visibility: "hidden" as const } : undefined;
  const onPulse = useCallback((p: GlobePulse) => setPulse(p), []);
  // the globe rises and grows into place with the scroll (its own spin carries on inside); the count lifts with it
  useScrubEach(ref, "[data-globe]", { scale: 0.62, yPercent: 22, rotation: -14 }, { scale: 1, yPercent: 0, rotation: 0 }, { start: "top 100%", end: "top 15%" });
  useScrubEach(ref, "[data-count]", { yPercent: 60 }, { yPercent: 0 }, { start: "top 100%", end: "top 55%" });
  // this section arrives in its own chunk, after the page above has been measured: the page re-measures itself when
  // it lands (useHomeScrollSync), once the scroll is at rest
  const { data: rows } = useCountryCounts(near);
  const locale = lang === "es" ? "es-PR" : "en-US";
  const count = useMemo(() => (rows ? new Set(rows.map((r) => normalizeCountry(r.country))).size : undefined), [rows]);

  return (
    <section ref={ref} id="wave" className="relative isolate overflow-hidden bg-white text-pkf-navy">
      {/* the gold field wipes in from the right after the white live numbers */}
      <FieldWipe tone="bg-pkf-gold" from="right" />
      {/* the page's long ribbon (thread.tsx, piece 7) */}
      <ThreadPiece k={7} />
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 px-5 pt-20 md:px-10 lg:min-h-[min(100svh,980px)] lg:grid-cols-12 lg:items-center lg:px-14 lg:py-24">
        <div className="relative z-[2] lg:col-span-5">
          <FadeUp>
            <p className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
          </FadeUp>
          <RiseHeadline
            className="display-xl mt-6"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <FadeUp delay={0.1}>
            <p className="mt-6 max-w-[38ch] text-lg font-semibold leading-snug md:text-xl">{c.body}</p>
          </FadeUp>
          <div data-count className="mt-8 flex items-end gap-4">
            <RollingNumber value={count} locale={locale} placeholder="00" className="giant text-[clamp(4.5rem,2rem+7vw,9rem)]" />
            <p className="max-w-[12ch] pb-3 text-lg font-extrabold leading-tight md:text-xl">{c.countries}</p>
          </div>
          <FadeUp className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" delay={0.15}>
            <Magnetic>
              <Link to="/get-involved/ambassadors" className="btn-pkf btn-pkf--xl">
                {c.cta}
                <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <Link to="/map" className="inline-flex min-h-[44px] items-center gap-2 text-lg font-extrabold underline decoration-2 underline-offset-[6px] hover:decoration-pkf-magenta">
              {c.mapLink}
            </Link>
          </FadeUp>
        </div>

        {/* the globe: bleeds off the right edge on desktop, off both sides on phones */}
        <div className="relative z-[1] mx-[-25vw] mt-2 aspect-square md:mx-[-8vw] lg:absolute lg:end-[-16vw] lg:top-1/2 lg:mx-0 lg:mt-0 lg:w-[min(74vw,124svh,1180px)] lg:-translate-y-1/2">
          {/* flat ribbon: the half behind the globe (the half in front is drawn again above it) */}
          <div className="hidden lg:contents">
            <SectionRibbon {...ringProps} engine="svg" style={ringFlat} />
          </div>
          <div data-globe className="absolute inset-0">
            {near && rows && (
              <LiveGlobe
                countries={rows}
                pulse={pulse}
                label={c.mapAlt}
                className="absolute inset-0"
                fallback={<div className="absolute inset-[18%] rounded-full bg-pkf-sky" aria-hidden="true" />}
              />
            )}
          </div>
          <div className="hidden lg:contents">
            <SectionRibbon {...ringProps} engine="svg" front={RING_FRONT} className="z-[2]" style={ringFlat} />
            {ring3D && look === "A" && (
              <SectionRibbon
                {...ringProps}
                wraps={[{ circle: { cx: GLOBE.cx, cy: GLOBE.cy, r: GLOBE.r }, over: ["front", "behind"] }]}
                onLive={setRingLive}
                className="z-[2]"
              />
            )}
            {/* look B: the real ring. It draws in quickly once the globe has settled (done by the time the globe is
                mid-screen), then keeps turning. Wide screens only, as in A: on a phone the globe fills the width, so
                there is no room to see a ring go round it. */}
            {ring3D && look === "B" && (
              <SectionRibbon {...ringProps} scrubStart="top 12%" scrubEnd="top -12%" ring={RING_B} satin={RING_B_SATIN} onLive={setRingLive} className="z-[2]" />
            )}
          </div>
        </div>
      </div>

      {/* the latest pledges, lighting up the globe one by one */}
      {near && <LatestPledges enabled={onScreen} onPulse={onPulse} />}
    </section>
  );
}
