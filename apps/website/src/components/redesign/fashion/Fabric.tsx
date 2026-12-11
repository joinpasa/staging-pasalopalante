import { FadeUp } from "@/components/home/motion";
import { KF_LOGO_WHITE, LAFC_LOGO, LAFC_LOGO_SIZE } from "./config";
import { useFashionCopy } from "./copy";
import Zip from "./Zip";

/** The campaign's message, "Fashion beyond borders. Kindness without borders.", which opens the four pillars. */
export default function Fabric() {
  const m = useFashionCopy();
  return (
    <section aria-labelledby="fk-fabric" className="fk-fabric">
      <Zip />
      <div className="fk-split fk-split--message">
        <div className="fk-split__la">
          <FadeUp>
            <p className="fk-serif fk-say">{m.fabric.power}</p>
            <div className="fk-lockup mt-10 md:mt-14">
              <img src={KF_LOGO_WHITE} alt="Kindness Forward" width={1098} height={320} loading="lazy" className="fk-lockup__kf" />
              <span aria-hidden="true" className="fk-lockup__rule" />
              <img src={LAFC_LOGO} alt="LA Fashion Closet" {...LAFC_LOGO_SIZE} loading="lazy" className="fk-lockup__la" />
            </div>
          </FadeUp>
        </div>
        <div className="fk-split__kf fk-split__kf--white">
          <FadeUp delay={0.1}>
            <p className="fk-say fk-say--kf">{m.fabric.standards}</p>
            <p className="fk-body mt-7">{m.fabric.not}</p>
          </FadeUp>
        </div>
      </div>
      <div className="fk-wrap fk-fabric__title">
        <FadeUp>
          <h2 id="fk-fabric" className="fk-h2">
            {m.fabric.title1} <span className="fk-serif">{m.fabric.title2}</span>
          </h2>
          <p className="fk-body mt-5">{m.fabric.sub}</p>
        </FadeUp>
      </div>
    </section>
  );
}
