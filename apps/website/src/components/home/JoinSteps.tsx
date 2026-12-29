import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUpRight, Instagram } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { openAppInBrowser } from "@shared/lib/installTrigger";
import { gsap } from "@/lib/motion";
import LoopVideo from "@/components/brand/LoopVideo";
import PhotoStack from "@/components/brand/PhotoStack";
import QuickPledgeForm from "@/components/commit/QuickPledgeForm";
import PledgeCounter from "@/components/commit/PledgeCounter";
import DownloadAppButton from "@/components/DownloadAppButton";
import hands from "@/assets/home/hands-card.webp";
import handsCut from "@/assets/home/hands-card-cut.webp";
import { useHomeCopy } from "./copy";
import { seasonDaysLeft } from "./data";
import { FadeUp, FieldWipe, RiseHeadline, useScrubEach } from "./motion";
import { HANDLES } from "./socials";
import { ThreadPiece } from "./thread";

// Chin's order (2 Dec 2026): follow and share, register your pledge, then amplify through the four pillars.

const V = "/home/video/";
const STICK = 92; // px from the top where the first card sticks (under the 72 px bar)
const STEP_GAP = 22; // each later card sticks this much lower, so the edges of the earlier ones show

/*
 * The hand-off photo, wrapped like a gift: one band of ribbon comes in from the sky on the left, runs under the card
 * and behind the man's foot, then crosses over the giving arm (the in-front copy) and leaves on the right. Fractions
 * of the photo box (3:4). The card itself (x 0.42-0.63, y 0.57-0.71) is kept clear.
 */
// (10 Dec 2026: the hand-off photo's own ribbon, which crossed in front of the photo, is gone; the page's background
// ribbon, thread.tsx, passes behind it instead. Simone: a ribbon never covers a picture.)

type Tone = { card: string; text: string; num: string };
const TONES: Tone[] = [
  { card: "bg-pkf-gold", text: "text-pkf-navy", num: "text-pkf-navy" },
  { card: "bg-pkf-sky", text: "text-pkf-navy", num: "text-white" },
  { card: "bg-pkf-magenta", text: "text-white", num: "text-pkf-gold" },
];

/**
 * How to join: three big colour cards with real footage that stack as you scroll (each one sticks, and the one
 * underneath settles back a little as the next lands), then the pledge itself next to the hand-off photo.
 */
export default function JoinSteps() {
  const { t } = useLanguage();
  const c = useHomeCopy().join;
  const listRef = useRef<HTMLOListElement>(null);
  // each card's footage opens out from a window and its number rises as the card comes up the screen (scrubbed)
  useScrubEach(listRef, "[data-step-media]", { clipPath: "inset(14% 12% 14% 12%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, { start: "top 100%", end: "top 45%" });
  useScrubEach(listRef, "[data-step-num]", { yPercent: 55, rotation: -8 }, { yPercent: 0, rotation: 0 }, { start: "top 100%", end: "top 55%" });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const cards = Array.from(list.querySelectorAll<HTMLElement>("[data-step-card]"));
      const tweens = cards.slice(0, -1).map((card, i) =>
        gsap.to(card, {
          scale: 0.92,
          transformOrigin: "50% 0%",
          ease: "none",
          scrollTrigger: {
            trigger: cards[i + 1],
            start: "top bottom",
            end: `top top+=${STICK + (i + 1) * STEP_GAP}`,
            scrub: true,
          },
        }),
      );
      return () => tweens.forEach((tw) => tw.scrollTrigger?.kill());
    });
    return () => mm.revert();
  }, []);

  const steps = [
    {
      title: c.step1Title,
      body: c.step1Body,
      video: "step-share",
      position: "22% 50%",
      extra: (
        <ul className="mt-7 grid max-w-[460px] gap-2.5">
          {HANDLES.map((h) => (
            <li key={h.handle}>
              <a
                href={h.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-[3px] bg-white px-4 py-3 text-pkf-navy shadow-[0_18px_30px_-22px_rgba(14,35,75,0.7)] transition-transform duration-300 hover:translate-x-1"
              >
                <Instagram size={22} className="shrink-0 text-pkf-magenta" aria-hidden="true" />
                <span className="min-w-0 text-lg font-extrabold leading-tight group-hover:underline group-hover:underline-offset-4 md:text-xl">{h.handle}</span>
                <span className="ms-auto hidden text-sm font-semibold sm:block">{h.name}</span>
              </a>
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: c.step2Title,
      body: c.step2Body,
      video: "step-pledge",
      position: "50% 50%",
      extra: (
        <button type="button" onClick={() => smoothScrollTo("get-involved-inline")} className="btn-pkf btn-pkf--xl btn-pkf--white mt-8">
          {c.step2Cta}
          <ArrowDown size={22} className="btn-arrow" aria-hidden="true" />
        </button>
      ),
    },
    {
      title: c.step3Title,
      body: c.step3Body,
      video: "step-amplify",
      position: "50% 40%",
      extra: (
        <>
          <ul className="mt-7 flex flex-wrap gap-2.5">
            {c.pillars.map((p, i) => (
              <li key={p} className={`tag-bar tag-bar--white text-lg font-extrabold md:text-xl ${i % 2 ? "tag-tilt-r" : "tag-tilt-l"}`}>
                {p}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => smoothScrollTo("join")}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-start text-lg font-extrabold underline decoration-2 underline-offset-[6px] hover:decoration-pkf-gold"
          >
            {c.pillarsLink}
            <ArrowDown size={20} aria-hidden="true" />
          </button>
        </>
      ),
    },
  ];

  return (
    <>
      <section id="how-it-works" className="relative isolate scroll-mt-[72px] bg-white pb-16 md:pb-24">
        {/* an orange field wipes in from the right after the sky Meditation Day part; the steps' own cards stay gold, sky and magenta */}
        <FieldWipe tone="bg-pkf-orange" from="right" />
        {/* (10 Dec: no ribbon behind the step cards: they stack as the page scrolls, so a ribbon behind them showed as flat
            bars and loose loops between the cards; Simone and Edith saw it as broken.) 11 Dec, Simone asked for one back
            beside the heading: piece 3 lives in this top part only (the section's top, the heading and the gap down to the
            first card), so the stacking cards never cross it. The gap under the heading is 130 px (phones) and 160 px
            taller than it was: the least that lets the ribbon run left to right under the heading, with its swirl
            beside it, at every screen size from 390 to 2560 px; with less, it could only lie flat along the bottom. */}
        <div className="relative pb-[170px] pt-16 md:pb-[216px] md:pt-24">
          <ThreadPiece k={3} />
          <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
          {/* the last chapter of the "why" story (Chin's order): your turn, then join, follow and share, pledge, amplify */}
          <FadeUp>
            <p className="tag-bar tag-bar--white tag-tilt-l mb-6 text-xl font-extrabold md:text-2xl">{c.lead}</p>
          </FadeUp>
          <RiseHeadline
            className="display-xl max-w-[14ch] text-pkf-navy"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          </div>
        </div>

        <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
          <ol ref={listRef} className="space-y-6 lg:space-y-[14vh]">
            {steps.map((s, i) => {
              const tone = TONES[i];
              return (
                <li key={s.video} className="lg:sticky" style={{ top: STICK + i * STEP_GAP }}>
                  <article
                    data-step-card
                    className={`relative grid overflow-hidden rounded-[4px] shadow-[0_40px_70px_-40px_rgba(14,35,75,0.6)] lg:h-[min(calc(100svh-150px),700px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] ${tone.card} ${tone.text}`}
                  >
                    <div className="relative order-2 flex flex-col px-6 pb-9 pt-7 md:px-10 md:pb-12 lg:order-1 lg:justify-center lg:px-12 lg:py-12 xl:px-14">
                      <span data-step-num className={`giant block leading-[0.8] ${tone.num}`} style={{ fontSize: "clamp(5.5rem, 3rem + 7vw, 11rem)" }} aria-hidden="true">
                        {i + 1}
                      </span>
                      <h3 className="display-lg mt-4 font-extrabold">
                        <span className="sr-only">{i + 1}. </span>
                        {s.title}
                      </h3>
                      <p className="mt-4 max-w-[34ch] text-lg font-semibold leading-snug md:text-[1.35rem]">{s.body}</p>
                      {s.extra}
                    </div>
                    <div data-step-media className="relative order-1 aspect-video lg:order-2 lg:aspect-auto">
                      <LoopVideo src={`${V}${s.video}.mp4`} poster={`${V}${s.video}.webp`} label={s.title} position={s.position} className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Step 2, right here: the hand-off photo, on white with a sky block behind it, and the pledge form.
          The photo stays in view (sticky) while the long form scrolls past, so no empty colour field opens up.
          overflow-clip, not overflow-hidden: a hidden overflow would switch the sticky photo off. */}
      <section aria-labelledby="pledge-heading" className="relative isolate overflow-clip bg-white">
        {/* the page's long ribbon (thread.tsx, piece 4) */}
        <ThreadPiece k={4} />
        <div className="grid lg:min-h-[100svh] lg:grid-cols-2">
          <div className="relative flex items-start justify-center px-5 pb-6 pt-14 md:px-10 lg:pb-24 lg:pt-24">
            {/* (data-thread-avoid-sticky: on a computer the photo slides with the page, so the background ribbon can't
                hide behind it and keeps clear instead) */}
            <div data-thread-avoid-sticky className="relative lg:sticky lg:top-[110px]">
              <span aria-hidden="true" className="absolute -bottom-5 -start-5 h-[62%] w-[78%] bg-pkf-sky md:-bottom-7 md:-start-7" />
              <PhotoStack
                src={hands}
                cut={handsCut}
                alt={c.photoAlt}
                aspect={3 / 4}
                className="w-[min(78vw,470px,36svh)] shadow-[0_40px_70px_-40px_rgba(14,35,75,0.7)] lg:w-[min(36vw,calc((100svh-190px)*0.75),560px)]"
              >
                <span className="tag-bar tag-bar--gold tag-tilt-l absolute start-[6%] top-[5%] text-xl font-extrabold md:text-2xl">{c.photoTag}</span>
              </PhotoStack>
            </div>
          </div>

          <div id="get-involved-inline" className="scroll-mt-[72px] px-5 pb-20 pt-14 md:px-10 lg:px-14 lg:pb-24 lg:pt-24 xl:px-20">
            <p className="tag-bar tag-bar--sky tag-tilt-l text-base font-extrabold md:text-lg">{c.formEyebrow}</p>
            <h2 id="pledge-heading" className="display-xl mt-5 text-pkf-navy">
              <span className="hl-light block">{c.formLine1}</span>
              <span className="hl-heavy block">{c.formLine2}</span>
            </h2>
            <p className="mt-5 max-w-[40ch] text-lg font-semibold leading-snug text-pkf-navy md:text-xl">{seasonDaysLeft() > 0 ? c.formBody : c.formBodyAfter}</p>

            <PledgeCounter className="mt-8 border-y-2 border-pkf-navy py-6" />

            <p className="mt-8 text-base text-pkf-navy">
              {t.howItWorks.groupPledgePrompt}{" "}
              <a href="https://passkindnessforward.com/partners/apply" className="font-extrabold underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
                {t.howItWorks.groupPledgeLink}
              </a>
            </p>

            <div className="form-bold mt-6 max-w-[620px]">
              <QuickPledgeForm />
            </div>

            {/* the app, deliberately not a fourth step */}
            <FadeUp className="mt-10 flex max-w-[620px] flex-wrap items-center justify-between gap-4 border-t-2 border-pkf-navy pt-6">
              <div>
                <p className="text-base font-extrabold text-pkf-navy">{t.howItWorks.appStripEyebrow}</p>
                <p className="text-sm text-pkf-navy">{t.howItWorks.appStripBody}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={openAppInBrowser} className="btn-pkf-line min-h-[44px] !px-4 !py-2.5 text-sm">
                  {t.howItWorks.appStripCta}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
                <DownloadAppButton className="btn-pkf-line min-h-[44px] !px-4 !py-2.5 text-sm" />
              </div>
            </FadeUp>
          </div>
        </div>
      </section>
    </>
  );
}
