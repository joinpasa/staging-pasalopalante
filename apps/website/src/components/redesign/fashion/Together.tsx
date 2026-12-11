import { useRef } from "react";
import { ArrowUpRight, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { FadeUp } from "@/components/home/motion";
import { HANDLES } from "@/components/redesign/act/FollowShare";
import Thread from "@/components/redesign/meditation/Thread";
import { LAFC_INSTAGRAM, LAFC_URL, PRESS_URL } from "./config";
import { useFashionCopy } from "./copy";
import ShareButtons from "./ShareButtons";

/** Who is behind it: what each organisation brings, half and half. */
export function Together() {
  const m = useFashionCopy();
  return (
    <section aria-labelledby="fk-together" className="fk-together">
      <h2 id="fk-together" className="sr-only">
        {m.together.title}
      </h2>
      <div className="fk-split">
        <div className="fk-split__kf fk-split__kf--white">
          <FadeUp>
            <p className="fk-body">{m.together.kf}</p>
            <Link to={PRESS_URL} className="fk-linkline fk-linkline--navy mt-6">
              {m.together.press}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </FadeUp>
        </div>
        <div className="fk-split__la">
          <FadeUp>
            <p className="fk-body">{m.together.lafc}</p>
            <a href={LAFC_URL} target="_blank" rel="noopener noreferrer" className="fk-linkline mt-6">
              {m.together.visit}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <blockquote className="mt-10">
              <p className="fk-serif fk-gold text-[1.9rem] leading-[1.15] md:text-[2.4rem]">{m.together.quote}</p>
              <footer className="mt-3 text-[1rem] font-semibold">{m.together.quoteBy}</footer>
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
