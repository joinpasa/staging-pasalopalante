import { useRef } from "react";
import { ArrowUpRight, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { FadeUp, PhotoReveal } from "@/components/home/motion";
import { HANDLES } from "@/components/redesign/act/FollowShare";
import Thread from "@/components/redesign/meditation/Thread";
import { KF_LOGO_WHITE, LAFC_INSTAGRAM, LAFC_LOGO, LAFC_LOGO_SIZE, LAFC_URL, PHOTOS, PRESS_URL } from "./config";
import { useFashionCopy } from "./copy";
import ShareButtons from "./ShareButtons";

/** Who is behind it: both logos and what each organisation brings, on the evening navy LA Fashion Closet's logo needs. */
export function Together() {
  const m = useFashionCopy();
  return (
    <section aria-labelledby="fk-together" className="fk-together">
      <div className="fk-wrap grid items-center gap-12 py-20 md:py-28 lg:grid-cols-[6fr_5fr] lg:gap-20 lg:py-36">
        <div>
          <FadeUp>
            <h2 id="fk-together" className="fk-h2 text-white">
              {m.together.title1} <span className="fk-serif fk-gold">{m.together.title2}</span>
            </h2>
          </FadeUp>
          <div className="mt-12 grid gap-11">
            <FadeUp>
              <img src={LAFC_LOGO} alt="LA Fashion Closet" {...LAFC_LOGO_SIZE} loading="lazy" className="h-auto w-[230px] max-w-[70%]" />
              <p className="fk-body mt-5 text-white">{m.together.lafc}</p>
            </FadeUp>
            <FadeUp>
              <img src={KF_LOGO_WHITE} alt="Kindness Forward" width={1098} height={320} loading="lazy" className="h-auto w-[210px] max-w-[65%]" />
              <p className="fk-body mt-5 text-white">{m.together.kf}</p>
            </FadeUp>
          </div>
          <FadeUp className="mt-11 flex flex-wrap gap-x-9 gap-y-3 text-[1.05rem]">
            <a href={LAFC_URL} target="_blank" rel="noopener noreferrer" className="fk-linkline">
              {m.together.visit}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <Link to={PRESS_URL} className="fk-linkline">
              {m.together.press}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </FadeUp>
        </div>
        <div>
          <PhotoReveal src={PHOTOS.hands} alt={m.together.photoAlt} className="aspect-[6/7] w-full rounded-[6px]" from="bottom" objectPosition="50% 0" />
          <FadeUp>
            <blockquote className="mt-7">
              <p className="fk-serif fk-gold text-[1.9rem] leading-[1.15] md:text-[2.3rem]">{m.together.quote}</p>
              <footer className="mt-3 text-[1rem] font-semibold text-white">{m.together.quoteBy}</footer>
            </blockquote>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/** The close: pass it on, and the accounts to follow in the team's order, then LA Fashion Closet's. */
export function PassItOn() {
  const m = useFashionCopy();
  const band = useRef<HTMLDivElement>(null);
  const handles = [...HANDLES, { handle: "@lafashioncloset", href: LAFC_INSTAGRAM }];
  return (
    <section aria-labelledby="fk-share" className="md-sec relative bg-white">
      <div className="fk-wrap pb-4 pt-20 md:pt-28">
        <FadeUp>
          <h2 id="fk-share" className="fk-h2">
            {m.share.title1} <span className="fk-serif text-pkf-magenta">{m.share.title2}</span>
          </h2>
          <ShareButtons className="mt-8" />
        </FadeUp>
        <FadeUp className="mt-12">
          <p className="fk-q">{m.share.follow}</p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {handles.map((h) => (
              <li key={h.handle}>
                <a href={h.href} target="_blank" rel="noopener noreferrer" className="fk-share fk-share--wide">
                  <Instagram size={19} aria-hidden="true" />
                  {h.handle}
                </a>
              </li>
            ))}
          </ul>
          <p className="fk-small mt-10">{m.together.photoCredit}</p>
        </FadeUp>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={6} band={band} loopAt={0.4} />
    </section>
  );
}
