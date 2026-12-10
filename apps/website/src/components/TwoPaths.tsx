import { motion, useInView } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Megaphone } from "lucide-react";
import communityIndividual from "@/assets/community-individual.webp";
import communityAmbassador from "@/assets/community-ambassador.webp";
import communityPartners from "@/assets/community-partners.webp";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.7 },
  }),
};

interface PathCard {
  key: string;
  visual: ReactNode;
  title: string;
  subtitle: string;
  body: string;
  bullets: string[];
  cta: ReactNode;
}

const photo = (src: string, alt: string) => (
  <img src={src} alt={alt} className="w-full h-full object-cover" loading="lazy" />
);

/**
 * "Your Place in the Wave": one card per way to join. 3 Dec 2026 (team via Simone): four
 * paths, Individuals, Ambassadors, Organizations and Kindness Champions (celebrities,
 * athletes, artists, creators and influencers). The Champions card uses a brand-colour
 * tile until there is a consented photo to put there; its button opens the pledge form
 * with the Champion role already chosen.
 */
const TwoPaths = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const { t } = useLanguage();
  const tp = t.twoPaths;

  const cards: PathCard[] = [
    {
      key: "individuals",
      visual: photo(communityIndividual, "Individual acts of kindness"),
      title: tp.indTitle,
      subtitle: tp.indSubtitle,
      body: tp.indBody,
      bullets: [tp.indBullet1, tp.indBullet2, tp.indBullet3, tp.indBullet4, tp.indBullet5],
      cta: (
        <button
          type="button"
          onClick={() => smoothScrollTo("get-involved-inline")}
          className="btn-primary w-full text-center mt-auto"
        >
          {tp.indCta}
        </button>
      ),
    },
    {
      key: "ambassadors",
      visual: photo(communityAmbassador, "An ambassador organizing their community"),
      title: tp.ambTitle,
      subtitle: tp.ambSubtitle,
      body: tp.ambBody,
      bullets: [tp.ambBullet1, tp.ambBullet2, tp.ambBullet3, tp.ambBullet4],
      cta: (
        <Link to="/get-involved/ambassadors" className="btn-secondary w-full text-center mt-auto">
          {tp.ambCta}
        </Link>
      ),
    },
    {
      key: "organizations",
      visual: photo(communityPartners, "Partners and groups volunteering together"),
      title: tp.grpTitle,
      subtitle: tp.grpSubtitle,
      body: tp.grpBody,
      bullets: [tp.grpBullet1, tp.grpBullet2, tp.grpBullet3, tp.grpBullet4],
      cta: (
        <Link to="/get-involved/companies" className="btn-secondary w-full text-center mt-auto">
          {tp.grpCta}
        </Link>
      ),
    },
    {
      key: "champions",
      visual: (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #d81b60 0%, #f37023 55%, #fdb813 100%)" }}
          aria-hidden="true"
        >
          <span className="flex items-center justify-center w-20 h-20 rounded-full bg-white/20 ring-2 ring-white/60">
            <Megaphone className="text-white" size={40} strokeWidth={2} />
          </span>
        </div>
      ),
      title: tp.champTitle,
      subtitle: tp.champSubtitle,
      body: tp.champBody,
      bullets: [tp.champBullet1, tp.champBullet2, tp.champBullet3, tp.champBullet4],
      cta: (
        <Link to="/commit?role=champion" className="btn-secondary w-full text-center mt-auto">
          {tp.champCta}
        </Link>
      ),
    },
  ];

  return (
    <section id="join" ref={ref} className="bg-warm-sand section-padding py-10 md:py-14">
      <div className="max-w-7xl mx-auto">
        <motion.p custom={0} variants={fadeUp} initial="hidden" animate={inView ? "visible" : "hidden"} className="eyebrow mb-3 text-center">
          {tp.eyebrow}
        </motion.p>

        <motion.h2 custom={1} variants={fadeUp} initial="hidden" animate={inView ? "visible" : "hidden"} className="headline-lg text-foreground mb-3 text-center">
          {tp.heading}
        </motion.h2>

        <motion.p custom={2} variants={fadeUp} initial="hidden" animate={inView ? "visible" : "hidden"} className="body-lg text-muted-foreground max-w-2xl mx-auto text-center mb-8">
          {tp.body}
        </motion.p>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          {cards.map((c, i) => (
            <motion.div
              key={c.key}
              custom={3 + i}
              variants={fadeUp}
              initial="hidden"
              animate={inView ? "visible" : "hidden"}
              className="bg-background rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="h-40 overflow-hidden shrink-0">{c.visual}</div>
              <div className="p-6 flex flex-col flex-1">
                <h3 className="headline-md text-lg md:text-xl text-foreground mb-2">{c.title}</h3>
                <p className="text-muted-foreground font-medium mb-4">{c.subtitle}</p>
                <p className="text-muted-foreground mb-6 text-sm leading-relaxed">{c.body}</p>
                <p className="text-foreground font-semibold mb-3 text-sm">{tp.whatYouGet}</p>
                <ul className="space-y-2 mb-8 text-sm text-foreground/80">
                  {c.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                {c.cta}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TwoPaths;
