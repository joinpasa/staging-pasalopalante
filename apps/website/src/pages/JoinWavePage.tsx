import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

import { useLanguage } from "@shared/contexts/LanguageContext";
import { useUI } from "@shared/contexts/UIContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import KindnessCard from "@shared/components/share/KindnessCard";
import CommitFlow from "@/components/commit/CommitFlow";
import CommitRoles from "@/components/commit/CommitRoles";
import { supabase } from "@shared/integrations/supabase/client";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { getStoredReferral } from "@shared/lib/referral";
import { useNoIndex } from "@/hooks/useNoIndex";
import { EASE } from "@/lib/motion";
import { pt } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { RiseHeadline } from "@/components/home/motion";
import { useActCopy, useCurated } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

interface Act {
  id: string;
  description: string | null;
  first_name: string | null;
  mode: string;
  photo_paths: string[] | null;
}

const PUBLIC_BUCKET = "kindness-photos";
function publicPhotoUrl(path: string) {
  return supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(path).data.publicUrl;
}

function Inner() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  const ac = useActCopy();
  const curated = useCurated();
  const reduce = useReducedMotion();
  const { openShareModal } = useUI();
  const [act, setAct] = useState<Act | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviterName, setInviterName] = useState<string | null>(null);

  useEffect(() => {
    const code =
      new URLSearchParams(window.location.search).get("r")?.trim() ||
      getStoredReferral();
    if (!code) return;
    (async () => {
      const { data } = await supabasePublic.rpc("referrer_display_name", { code });
      if (typeof data === "string" && data.trim()) setInviterName(data.trim());
    })();
  }, []);

  useEffect(() => {
    if (!id) {
      setAct(null);
      setLoading(false);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("acts_of_kindness")
        .select("id, description, first_name, mode, photo_paths")
        .eq("id", id)
        .eq("status", "published")
        .maybeSingle();
      setAct((data as Act) || null);
      setLoading(false);
    })();
  }, [id]);

  const photoUrl =
    act?.photo_paths && act.photo_paths.length > 0
      ? publicPhotoUrl(act.photo_paths[0])
      : null;

  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.75, ease: EASE, delay } };
  const intro = inviterName
    ? (curated ? ac.wave.invitedIntro : t.joinWave.invitedIntro).split("{name}").join(inviterName)
    : curated
      ? ac.wave.intro
      : t.joinWave.intro;

  return (
    <main className="bg-white pt-[72px]">
      {/* the invitation: a headline, one paragraph, and the card that was passed on */}
      <section className="relative overflow-x-clip pb-16 pt-12 md:pb-24 md:pt-20">
        <div className="mx-auto grid max-w-[1320px] items-center gap-16 px-5 md:px-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20 lg:px-14">
          <div>
            {curated ? (
              <RiseHeadline
                as="h1"
                play="load"
                className="act-h1 text-pkf-navy"
                lines={[
                  { segs: [{ text: inviterName ? ac.wave.invitedBy.replace("{name}", inviterName) : ac.wave.invited }], className: "hl-light" },
                  { segs: [{ text: ac.wave.line2 }, { text: ac.wave.line2Tag, className: "tag-bar tag-bar--gold act-tilt-l", whole: true }], className: "hl-heavy mt-1" },
                ]}
              />
            ) : (
              <>
                <p className="mb-3 text-[1.05rem] font-bold text-pkf-magenta">
                  {inviterName ? t.joinWave.invitedEyebrow.replace("{name}", inviterName) : t.joinWave.eyebrow}
                </p>
                <h1 className="act-h1 hl-heavy text-pkf-navy">{t.joinWave.heading}</h1>
              </>
            )}
            <motion.p className="lede mt-6 max-w-[50ch] font-medium" {...rise(0.3)}>
              {intro}
            </motion.p>
            <motion.div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4" {...rise(0.4)}>
              <a href="#pledge" className="btn-pkf">
                {curated ? ac.wave.nextTitle : t.joinWave.nextStepHeading}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </a>
              <button type="button" onClick={() => openShareModal()} className="act-link text-left font-bold">
                {curated ? ac.wave.shareCta : t.joinWave.shareCta}
              </button>
            </motion.div>
          </div>

          {/* the card that reached them, on a sky block, with the ribbon sweeping under it */}
          <div className="mx-auto w-full max-w-[440px]">
            <motion.p className="mb-5 text-center text-[0.98rem] font-bold text-pkf-navy" {...rise(0.2)}>
              {loading ? (
                <span className="opacity-0">.</span>
              ) : act ? (
                <>
                  {t.joinWave.featuredEyebrow}{" "}
                  <span className="tag-bar tag-bar--magenta">{act.first_name || t.inspiration.anonymous}</span>
                </>
              ) : (
                t.joinWave.genericEyebrow
              )}
            </motion.p>
            <div className="relative">
              <div className="pointer-events-none absolute -bottom-[90px] -left-[120px] -right-[120px] -top-[60px] z-0">
                <SectionRibbon
                  anchors={[pt(-0.04, 0.72), pt(0.42, 0.99), pt(1.04, 0.7)]}
                  tone="sun"
                  wmin={52}
                  wmax={62}
                  tip={170}
                  base={680}
                  minScale={0.7}
                  px={62}
                  pxSmall={40}
                  duration={1.8}
                  delay={0.5}
                />
              </div>
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 z-[1] rounded-[6px] bg-pkf-sky"
                style={{ rotate: -4 }}
                {...(reduce ? {} : { initial: { opacity: 0, rotate: 0 }, animate: { opacity: 1, rotate: -4 }, transition: { duration: 0.9, ease: EASE, delay: 0.2 } })}
              />
              <motion.div
                className="act-card-wrap relative z-[2]"
                style={reduce ? { rotate: 2 } : undefined}
                {...(reduce ? {} : { initial: { opacity: 0, y: 40, rotate: 0 }, animate: { opacity: 1, y: 0, rotate: 2 }, transition: { duration: 1, ease: EASE, delay: 0.3 } })}
              >
                {loading ? (
                  <div className="aspect-square rounded-[6px] bg-pkf-sky-wash animate-pulse" />
                ) : act ? (
                  <KindnessCard
                    variant="branded"
                    description={act.description}
                    firstName={act.first_name}
                    mode={act.mode}
                    seed={act.id}
                    photoUrl={photoUrl}
                  />
                ) : (
                  <KindnessCard
                    variant="branded"
                    description={t.joinWave.genericCardText}
                    firstName={t.joinWave.genericCardName}
                    mode={null}
                    seed="pasalo-generic"
                    photoUrl={null}
                  />
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* the pledge, the same three steps as /commit */}
      <section id="pledge" className="scroll-mt-24 border-t-2 border-pkf-hair py-16 md:py-24" aria-labelledby="wave-pledge-title">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20 lg:px-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-[1.05rem] font-bold text-pkf-orange">{curated ? ac.wave.next : t.joinWave.nextStepEyebrow}</p>
            <h2 id="wave-pledge-title" className="act-h2 hl-heavy mt-3 text-pkf-navy">
              {curated ? ac.wave.nextTitle : t.joinWave.nextStepHeading}
            </h2>
            <p className="lede mt-5 max-w-[44ch] font-medium">{curated ? ac.wave.nextBody : t.joinWave.nextStepBody}</p>
            <p className="mt-6 text-[0.98rem] font-semibold">
              {curated ? ac.wave.orShare : t.joinWave.orShare}{" "}
              <button type="button" onClick={() => openShareModal()} className="act-link font-bold">
                {curated ? ac.wave.shareCta : t.joinWave.shareCta}
              </button>
            </p>
          </div>
          <div>
            <CommitFlow />
          </div>
        </div>
      </section>

      {/* Lower content: roles & what you get */}
      <CommitRoles />
    </main>
  );
}

export default function JoinWavePage() {
  useNoIndex();
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Inner />
      <Footer />
    </div>
  );
}
