import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { toPng } from "html-to-image";
import { toast } from "sonner";

import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAuth } from "@shared/contexts/AuthContext";
import { useUI } from "@shared/contexts/UIContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ShareGraphic from "@shared/components/share/ShareGraphic";
import KindnessCard from "@shared/components/share/KindnessCard";
import ThanksSummary from "@shared/components/share/ThanksSummary";
import CheckInboxCard from "@shared/components/share/CheckInboxCard";
import { useShareActions } from "@shared/components/share/useShareActions";
import { buildShareOptions } from "@shared/components/share/buildShareOptions";
import ShareOptionsGrid from "@shared/components/share/ShareOptionsGrid";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@shared/components/ui/dialog";
import { supabase } from "@shared/integrations/supabase/client";
import { useReferralCode } from "@/hooks/useReferralCode";
import { siteOrigin, withReferral } from "@shared/lib/referral";
import { useNoIndex } from "@/hooks/useNoIndex";
import { EASE } from "@/lib/motion";
import { pt } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { RiseHeadline } from "@/components/home/motion";
import { noBang, useActCopy, useCurated } from "@/components/redesign/act/copy";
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
  const { user } = useAuth();
  const { openShareModal } = useUI();
  const navigate = useNavigate();
  const referralCode = useReferralCode(user?.id);
  const [searchParams, setSearchParams] = useSearchParams();
  const [act, setAct] = useState<Act | null>(null);
  const [loading, setLoading] = useState(true);
  const graphicRef = useRef<HTMLDivElement>(null);
  const [postShare, setPostShare] = useState<{ kind: "check_inbox" | "prefill"; email: string } | null>(null);
  const [showClaim, setShowClaim] = useState(false);
  const [readMoreOpen, setReadMoreOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    try {
      const raw = sessionStorage.getItem(`share_post_${id}`);
      if (raw) setPostShare(JSON.parse(raw));
    } catch { /* noop */ }
    (async () => {
      const { data } = await supabase
        .from("acts_of_kindness")
        .select("id, description, first_name, mode, photo_paths")
        .eq("id", id)
        .maybeSingle();

      // A just-submitted act is often still pending review, and the public
      // read policy only exposes published acts - so this fetch can come
      // back empty right after submitting, even though the act was saved
      // correctly. Fall back to what was actually submitted in this session.
      if (!data) {
        try {
          const raw = sessionStorage.getItem(`share_content_${id}`);
          if (raw) {
            const stashed = JSON.parse(raw);
            setAct({ id, ...stashed });
            setLoading(false);
            return;
          }
        } catch { /* noop */ }
      }
      setAct(data);
      setLoading(false);
    })();
  }, [id]);

  // After magic-link sign-in lands here (?claim=1), attach prior anonymous
  // acts, then continue on to the dashboard — that's the actual destination
  // "claim your profile" was for; staying on this static thank-you page
  // left people thinking the link had failed.
  useEffect(() => {
    if (!user) return;
    if (searchParams.get("claim") !== "1") return;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("claim_my_acts");
        if (error) throw error;
        if (typeof data === "number" && data > 0) {
          toast.success(t.share.claimedToast);
        }
      } catch (e) {
        // supabase-js resolves with { error } rather than rejecting on a
        // DB-level failure — without checking it explicitly, a genuine
        // claim failure looked identical to "nothing to claim" and the
        // person was silently sent on with their act never attached.
        console.error("claim_my_acts failed", e);
        toast.error("Couldn't link that act to your account — it's still saved, just not attached yet.");
      } finally {
        if (id) sessionStorage.removeItem(`share_post_${id}`);
        navigate("/account", { replace: true });
      }
    })();
  }, [user, searchParams, t, id, navigate]);

  async function generatePng(): Promise<Blob | null> {
    if (!graphicRef.current) return null;
    const dataUrl = await toPng(graphicRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#ffffff",
    });
    const res = await fetch(dataUrl);
    return await res.blob();
  }

  const shareUrl = id ? withReferral(`${siteOrigin()}/wave/${id}`, referralCode) : "";
  const shareText = `${act?.description || t.share.defaultGraphicLine} #PasaloPalante`;

  const shareActions = useShareActions({
    getImageBlob: generatePng,
    shareUrl,
    shareText,
    labels: {
      copied: t.share.copied,
      instagramHint: t.share.shareDialog.instagramHint,
      shareFailed: t.share.shareDialog.shareFailed,
    },
  });
  const shareOptions = buildShareOptions(shareActions, {
    nativeShare: t.share.shareDialog.nativeShare,
    facebook: t.share.shareDialog.facebook,
    twitter: t.share.shareDialog.twitter,
    whatsapp: t.share.shareDialog.whatsapp,
    linkedin: t.share.shareDialog.linkedin,
    instagram: t.share.shareDialog.instagram,
    copyLink: t.share.shareDialog.copyLink,
    download: t.share.shareDialog.download,
  });

  function handleClaimProfile() {
    if (postShare?.kind === "check_inbox") {
      setShowClaim(true);
    } else {
      navigate("/auth?tab=signup");
    }
  }

  const photoUrl =
    act?.photo_paths && act.photo_paths.length > 0 ? publicPhotoUrl(act.photo_paths[0]) : null;

  // a made-up or unpublished id with nothing saved in this session: say so kindly, and keep the share buttons
  const missing = !loading && !act;
  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.75, ease: EASE, delay } };

  return (
    <main className="bg-white pt-[72px]">
      <Dialog open={readMoreOpen} onOpenChange={setReadMoreOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.share.readFullStory}</DialogTitle>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-foreground/90 leading-relaxed">{act?.description}</p>
        </DialogContent>
      </Dialog>

      {/* Off-screen graphic — powers the Download button only, never shown. */}
      <div
        aria-hidden
        style={{ position: "fixed", left: -10000, top: 0, width: 540, pointerEvents: "none", opacity: 0 }}
      >
        <ShareGraphic
          ref={graphicRef}
          description={act?.description}
          firstName={act?.first_name}
          mode={act?.mode}
          seed={act?.id}
          photoUrl={photoUrl}
        />
      </div>

      {/* the moment: thanks, the card, and the way to pass it on */}
      <section className="relative overflow-x-clip pb-12 pt-12 md:pb-16 md:pt-20">
        <div className="mx-auto grid max-w-[1320px] items-start gap-14 px-5 md:px-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20 lg:px-14">
          <div>
            {curated ? (
              <RiseHeadline
                as="h1"
                play="load"
                className="act-h1 text-pkf-navy"
                lines={[
                  { segs: [{ text: ac.thanks.line1 }], className: "hl-light" },
                  { segs: [{ text: ac.thanks.line2, className: "tag-bar tag-bar--sky act-tilt-l", whole: true }], className: "hl-heavy mt-2" },
                ]}
              />
            ) : (
              <h1 className="act-h1 hl-heavy text-pkf-navy">{noBang(t.share.thanksHeadingDesktop)}</h1>
            )}

            {user && (
              <motion.div className="mt-8 space-y-3" {...rise(0.3)}>
                <ThanksSummary userId={user.id} email={user.email || ""} />
              </motion.div>
            )}

            <motion.div className="mt-10" {...rise(0.4)}>
              <h2 className="text-[clamp(1.6rem,1.1rem+1.4vw,2.3rem)] font-[850] leading-tight tracking-[-0.03em] text-pkf-navy">
                {curated ? ac.thanks.passOn : t.share.thanksStageOneHeading}
              </h2>
              <p className="lede mt-3 max-w-[48ch] font-medium">{t.share.thanksStepTwoBody}</p>
              <div className="act-share-grid mt-6">
                <ShareOptionsGrid options={shareOptions} busy={shareActions.busy} />
              </div>
            </motion.div>

            <motion.div className="mt-10 border-t-2 border-pkf-hair pt-8" {...rise(0.5)}>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <button type="button" onClick={() => openShareModal()} className="btn-pkf">
                  {curated ? ac.thanks.another : t.share.shareAnother}
                  <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                </button>
                {!showClaim && (
                  user ? (
                    <Link to="/account" className="act-link font-bold">
                      {curated ? ac.thanks.profile : t.share.viewProfileCta}
                    </Link>
                  ) : (
                    <button type="button" onClick={handleClaimProfile} className="act-link text-start font-bold">
                      {curated ? ac.thanks.claim : `${t.share.claimProfilePrompt} ${t.share.claimProfileCta}`}
                    </button>
                  )
                )}
              </div>
              {showClaim && postShare && id && (
                <div className="mt-6">
                  <CheckInboxCard email={postShare.email} actId={id} />
                </div>
              )}
            </motion.div>
          </div>

          {/* the share card, on a gold block, wrapped by the ribbon */}
          <div className="mx-auto w-full max-w-[420px] lg:mt-6">
           <div className="relative">
            {/* the ribbon sweeps in under the card from the left and out to the right */}
            <div className="pointer-events-none absolute -bottom-[90px] -left-[70px] -right-[110px] -top-[60px] z-0">
              <SectionRibbon
                anchors={[pt(0, 0.7), pt(0.4, 0.99), pt(1.04, 0.74)]}
                tone="ember"
                wmin={52}
                wmax={62}
                tip={170}
                base={670}
                minScale={0.7}
                px={62}
                pxSmall={40}
                duration={1.8}
                delay={0.5}
              />
            </div>
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 z-[1] rounded-[6px] bg-pkf-gold"
              style={{ rotate: 4 }}
              {...(reduce ? {} : { initial: { opacity: 0, rotate: 0 }, animate: { opacity: 1, rotate: 4 }, transition: { duration: 0.9, ease: EASE, delay: 0.2 } })}
            />
            <motion.div
              className="relative z-[2]"
              {...(reduce ? {} : { initial: { opacity: 0, y: 40, rotate: 0 }, animate: { opacity: 1, y: 0, rotate: -2 }, transition: { duration: 1, ease: EASE, delay: 0.3 } })}
              style={reduce ? { rotate: -2 } : undefined}
            >
              {loading ? (
                <div className="aspect-square rounded-[6px] bg-pkf-sky-wash animate-pulse" />
              ) : (
                <div className="act-card-wrap">
                  <KindnessCard
                    variant="minimal"
                    showModeEyebrow
                    description={act?.description}
                    firstName={act?.first_name}
                    mode={act?.mode}
                    photoUrl={photoUrl}
                    seed={act?.id}
                    onReadMore={() => setReadMoreOpen(true)}
                  />
                </div>
              )}
            </motion.div>
           </div>
            {missing && (
              <p className="relative z-[2] mt-28 md:mt-32 rounded-[4px] bg-pkf-sky-wash px-5 py-4 text-[0.98rem] font-semibold text-pkf-navy" role="status">
                {ac.thanks.missing}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* go further: two real-photo cards */}
      <section className="act-further pb-20 pt-12 md:pb-28 md:pt-16" aria-labelledby="further-title">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-20">
            {curated ? (
              <RiseHeadline
                as="h2"
                className="act-h2 text-pkf-navy"
                lines={[
                  { segs: [{ text: ac.thanks.furtherLine1 }], className: "hl-light" },
                  { segs: [{ text: ac.thanks.furtherLine2 }], className: "hl-heavy" },
                ]}
              />
            ) : (
              <h2 className="act-h2 hl-heavy text-pkf-navy">{t.share.thanksStageTwoHeading}</h2>
            )}
            <p className="lede max-w-[44ch] font-medium">{curated ? ac.thanks.furtherBody : t.share.thanksStageTwoBody}</p>
          </div>
          <span id="further-title" className="sr-only">{t.share.thanksStageTwoHeading}</span>

          <div className="mt-12 grid gap-6 md:grid-cols-2 md:gap-8">
            {[
              {
                img: "/act/highfive-1400.webp",
                small: "/act/highfive-800.webp",
                pos: "50% 40%",
                title: curated ? ac.thanks.schoolTitle : t.share.thanksSchoolTitle,
                body: curated ? ac.thanks.schoolBody : t.share.thanksSchoolBody,
                cta: curated ? ac.thanks.schoolCta : t.share.thanksSchoolCta,
                to: "/contact",
                tone: "act-further__card--magenta",
              },
              {
                img: "/act/parade-1400.webp",
                small: "/act/parade-800.webp",
                pos: "50% 45%",
                title: curated ? ac.thanks.ambTitle : t.share.thanksAmbassadorTitle,
                body: curated ? ac.thanks.ambBody : t.share.thanksAmbassadorBody,
                cta: curated ? ac.thanks.ambCta : t.share.thanksAmbassadorCta,
                to: "/commit",
                tone: "act-further__card--sky",
              },
            ].map((card) => (
              <Link key={card.to} to={card.to} className={`act-further__card ${card.tone}`}>
                <span className="act-further__photo">
                  <img
                    src={card.small}
                    srcSet={`${card.small} 800w, ${card.img} 1400w`}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: card.pos }}
                  />
                </span>
                <span className="act-further__text">
                  <span className="act-further__title">{card.title}</span>
                  <span className="act-further__body">{card.body}</span>
                  <span className="act-further__cta">
                    {card.cta.replace(/\s*→$/, "")}
                    <ArrowRight size={20} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default function ShareThanks() {
  useNoIndex();
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Inner />
      <Footer />
    </div>
  );
}
