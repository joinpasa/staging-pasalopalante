import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Ribbon from "@/components/brand/Ribbon";
import { pt } from "@/lib/ribbon";
import photoLarge from "@/assets/account/account-sanjuan-1600.jpg";
import photoSmall from "@/assets/account/account-sanjuan-900.jpg";
import { useAccountBoxSize } from "@/hooks/useAccountBoxSize";
import { useAccountCopy } from "./copy";
import "./account.css";


/**
 * Sign in, sign up and reset password: a bright sky field with real people, the goal on tag bars and a ribbon
 * behind the photo, and the form on white beside it (above it on a phone). Presentation only: each page keeps its
 * own forms and handlers and passes them in as children.
 */
export default function AuthShell({
  children,
  logos = true,
  topOffset = false,
}: {
  children: ReactNode;
  /** show the two logos above the form (the sign-in page has no navbar) */
  logos?: boolean;
  /** leave room for the fixed navbar */
  topOffset?: boolean;
}) {
  const { c } = useAccountCopy();
  return (
    <div className={`acc flex flex-1 flex-col !bg-white lg:grid lg:min-h-[calc(100svh-var(--acc-top))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ${topOffset ? "[--acc-top:72px]" : "[--acc-top:0px]"}`}>
      {/* the colour field */}
      <aside className="relative overflow-hidden bg-[#00a3e0]">
        <div className="relative flex h-full flex-col px-5 pb-0 pt-5 md:px-10 md:pt-7 lg:px-[9%] lg:pb-[8%] lg:pt-[9%]">
          <p className="m-0 flex flex-col items-start text-[#0e234b]">
            <span className="bg-white px-[0.4em] pb-[0.12em] pt-[0.08em] text-[19px] font-semibold md:text-[24px] lg:text-[28px]">{c.authLine1}</span>
            <span
              className="-mt-0.5 ms-2 -rotate-2 bg-[#fdb813] px-[0.18em] pb-[0.04em] text-[50px] font-extrabold leading-[1.02] tracking-[-0.04em] md:text-[72px] lg:text-[88px]"
            >
              {c.authTag}
            </span>
            <span className="-mt-0.5 bg-white px-[0.35em] pb-[0.1em] pt-[0.04em] text-[24px] font-extrabold tracking-[-0.02em] md:text-[32px] lg:text-[40px]">
              {c.authLine2}
            </span>
          </p>

          {/* real people, big: in front of the ribbon */}
          <div className="relative mt-5 h-[128px] md:mt-6 md:h-[230px] lg:mt-auto lg:h-[clamp(280px,42vh,440px)]">
            {/* computer: the ribbon runs along the top of the photo and tucks behind it, both tips showing */}
            <AuthRibbon />
            <picture>
              <source media="(max-width: 767px)" srcSet={photoSmall} />
              {/* real people: a Pásalo Pa'lante moment in Old San Juan (from the 2025 music video) */}
              <img
                src={photoLarge}
                alt=""
                width={1600}
                height={900}
                className="absolute bottom-0 left-[-20px] h-full w-[calc(100%+40px)] max-w-none object-cover object-[50%_30%] md:left-[-40px] md:w-[calc(100%+80px)] lg:left-0 lg:w-full lg:rotate-[1.5deg] lg:rounded-[4px] lg:object-[50%_34%] lg:shadow-[0_24px_48px_-28px_rgba(14,35,75,0.55)]"
              />
            </picture>
            <span className="absolute -bottom-4 start-6 z-[1] hidden -rotate-2 bg-[#d81b60] px-3 py-1.5 text-[15px] font-extrabold text-white lg:inline-block">
              #PassKindnessForward
            </span>
          </div>
        </div>
      </aside>

      {/* the form */}
      <section className="flex flex-col items-center bg-white px-5 pb-12 pt-6 md:px-10 md:pt-8 lg:justify-center lg:py-16">
        <div className="w-full max-w-[440px]">
          {logos && (
            <Link to="/" className="mb-5 inline-flex items-center gap-3 md:mb-8" aria-label="Kindness Forward, home">
              <img
                src="/logo-PKF-horizontal-color.png"
                srcSet="/logo-PKF-horizontal-color.png 1x, /logo-PKF-horizontal-color@2x.png 2x"
                alt="Kindness Forward"
                width={274}
                height={80}
                className="h-10 w-auto"
              />
              <span className="h-7 w-px bg-[#dcecf5]" aria-hidden="true" />
              <img src="/logo-PPL.png" alt="Pásalo Pa'lante" width={940} height={474} className="h-8 w-auto" />
            </Link>
          )}
          {children}
        </div>
      </section>
    </div>
  );
}

/**
 * The /auth ribbon, drawn 1:1 in a box that spans the colour field just above the photo: 64 px at its widest, nearly
 * even, a long tapered tip at each end and one gentle dip. The bottom of the dip tucks behind the photo's top edge,
 * so it never crosses a face, and it stays below the words.
 */
function AuthRibbon() {
  const [ref, box] = useAccountBoxSize<HTMLDivElement>();
  return (
    <div ref={ref} className="pointer-events-none absolute -left-[11%] -right-[11%] -top-[140px] hidden h-[170px] lg:block" aria-hidden="true">
      {box && (
        <Ribbon
          anchors={[pt(26, 66), pt(box.w * 0.5, 122), pt(box.w - 24, 54)]}
          width={box.w}
          height={box.h}
          tone="sun"
          wmin={58}
          wmax={64}
          tip={140}
          px={64}
          pxSmall={40}
          duration={1.6}
          delay={0.3}
          viewAmount={0}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
