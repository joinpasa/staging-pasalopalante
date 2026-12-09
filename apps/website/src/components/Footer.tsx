import { Instagram, Facebook, Linkedin, Twitter, Youtube } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useUI } from "@shared/contexts/UIContext";

const TikTokIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16.6 5.82c-.8-.7-1.3-1.7-1.4-2.82h-3.09v12.4a2.59 2.59 0 01-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 004.02 1.19V7.11a4.85 4.85 0 01-2.62-1.29z" />
  </svg>
);

const PinterestIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2C6.5 2 2 6.5 2 12c0 4.2 2.6 7.8 6.3 9.3-.1-.8-.2-2 .1-2.9.2-.9 1.4-6 1.4-6s-.4-.7-.4-1.8c0-1.7 1-2.9 2.2-2.9 1 0 1.5.8 1.5 1.7 0 1-.7 2.6-1 4-.3 1.2.6 2.1 1.7 2.1 2.1 0 3.5-2.7 3.5-5.8 0-2.4-1.6-4.2-4.6-4.2-3.3 0-5.4 2.5-5.4 5.2 0 .9.3 1.6.7 2.1.2.2.2.3.1.5l-.3 1c-.1.3-.3.4-.6.2-1.3-.5-2-2.1-2-3.8 0-2.8 2.4-6.2 7.1-6.2 3.8 0 6.3 2.7 6.3 5.7 0 3.9-2.1 6.8-5.3 6.8-1.1 0-2.1-.6-2.4-1.2l-.7 2.6c-.2.9-.7 2-1.1 2.7.9.3 1.9.4 2.9.4 5.5 0 10-4.5 10-10S17.5 2 12 2z" />
  </svg>
);

const SOCIALS = [
  { icon: Instagram, href: "https://www.instagram.com/passkindnessforward/", label: "Instagram" },
  { icon: Facebook, href: "https://www.facebook.com/passkindnessforward", label: "Facebook" },
  { icon: TikTokIcon, href: "https://www.tiktok.com/@kindnessforward", label: "TikTok" },
  { icon: Youtube, href: "https://youtube.com/@passkindnessforward", label: "YouTube" },
  { icon: Linkedin, href: "https://www.linkedin.com/company/kindness-forward", label: "LinkedIn" },
  { icon: PinterestIcon, href: "https://www.pinterest.com/kindnessforward", label: "Pinterest" },
  { icon: Twitter, href: "https://x.com/kindnessfwd", label: "X (Twitter)" },
];

/**
 * Site footer, light (Dec 2026 redesign): pale sky background, the four-colour brand strip, the official logos,
 * navy type. Same links as before (join, explore, contact, socials and the legal row).
 */
const Footer = () => {
  const { t, lang } = useLanguage();
  const { openShareModal } = useUI();

  const linkClass = "text-[0.94rem] font-medium text-pkf-navy transition-colors hover:text-pkf-magenta";
  const headClass = "mb-4 text-sm font-extrabold text-pkf-navy";

  return (
    <footer className="bg-pkf-sky-wash">
      <span className="brand-strip" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <div className="mx-auto max-w-[1320px] px-5 pb-10 pt-14 md:px-10 md:pt-16 lg:px-14">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-12">
          <div className="col-span-2 md:col-span-6 lg:col-span-5">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex items-center gap-3"
              aria-label="Back to top"
            >
              <img
                src="/logo-PKF-horizontal-color.png"
                srcSet="/logo-PKF-horizontal-color.png 1x, /logo-PKF-horizontal-color@2x.png 2x"
                alt="Kindness Forward"
                width={274}
                height={80}
                className="h-11 w-auto"
                loading="lazy"
              />
              <span className="h-8 w-px bg-pkf-navy/20" aria-hidden="true" />
              <img src="/logo-PPL.png" alt="Pásalo Pa'lante" width={940} height={474} className="h-8 w-auto" loading="lazy" />
            </a>
            <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-pkf-navy">
              {t.footer.brand}{" "}
              <span className="whitespace-nowrap">
                {t.footer.poweredBy}{" "}
                <a
                  href="https://teamopr.org/pasalo-palante/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline-offset-2 hover:underline"
                >
                  {t.footer.teAmoPR}
                </a>
                .
              </span>
            </p>
            <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-pkf-navy">{t.footer.passKindnessForward}</p>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-[#4a5a78]">
              Pásalo Pa'lante is a sister initiative of Te Amo PR, a U.S. 501(c)(3) nonprofit. EIN 66-0975633 · 550 Av. de la Constitución #905, San Juan, PR.{" "}
              {lang === "es" ? "Pass Kindness Forward es una iniciativa de Te Amo PR." : "Pass Kindness Forward is an initiative of Te Amo PR."}
            </p>
          </div>

          <div className="md:col-span-3 lg:col-span-2">
            <h4 className={headClass}>{t.footer.joinHeader}</h4>
            <ul className="space-y-2.5">
              <li><a href="/get-involved" className={linkClass}>{t.footer.getInvolved}</a></li>
              <li><a href="/commit" className={linkClass}>Pledge</a></li>
              <li>
                <button type="button" onClick={() => openShareModal()} className={`${linkClass} text-start`}>
                  {t.footer.shareAct}
                </button>
              </li>
              <li><a href="/donate" className={linkClass}>{t.footer.donateNow}</a></li>
            </ul>
          </div>

          <div className="md:col-span-3 lg:col-span-2">
            <h4 className={headClass}>{t.footer.learnHeader}</h4>
            <ul className="space-y-2.5">
              <li><a href="/#story" className={linkClass}>{t.footer.ourStory}</a></li>
              <li><a href="/programs" className={linkClass}>{t.footer.howItWorks}</a></li>
              <li><a href="/about" className={linkClass}>About</a></li>
              <li><a href="/partners" className={linkClass}>{t.navbar.partners}</a></li>
              <li><a href="/ideas" className={linkClass}>{t.footer.ideas}</a></li>
              <li><a href="/wall" className={linkClass}>{t.footer.wallOfKindness}</a></li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-12 lg:col-span-3">
            <h4 className={headClass}>{t.footer.connectHeader}</h4>
            <ul className="space-y-2.5">
              <li><a href="mailto:info@passkindnessforward.com" className={linkClass}>info@passkindnessforward.com</a></li>
              <li className="text-[0.94rem] font-medium text-pkf-navy">(787) 705-0778</li>
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {SOCIALS.map(({ icon: Icon, href, label }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Kindness Forward on ${label} (opens in a new tab)`}
                  className="grid h-10 w-10 place-items-center rounded-[4px] bg-white text-pkf-navy shadow-[0_0_0_1px_#dcecf5] transition-[transform,color] duration-300 hover:-translate-y-0.5 hover:text-pkf-magenta"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
            <p className="mt-4 text-sm font-extrabold text-pkf-navy">#PassKindnessForward</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-pkf-navy/10 pt-7 md:flex-row">
          <p className="text-xs font-medium text-[#4a5a78]">{t.footer.copyright}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-medium text-[#4a5a78]">
            <a href="/terms" className="hover:text-pkf-navy">{t.footer.termsOfService}</a>
            <span aria-hidden="true">·</span>
            <a href="/privacy" className="hover:text-pkf-navy">{t.footer.privacyPolicy}</a>
            <span aria-hidden="true">·</span>
            <a href="/community-guidelines" className="hover:text-pkf-navy">{t.footer.communityGuidelines}</a>
            <span aria-hidden="true">·</span>
            <a href="/contact" className="hover:text-pkf-navy">{t.footer.contact}</a>
            <span aria-hidden="true">·</span>
            <a href="https://weandgoliath.com/" target="_blank" rel="noopener noreferrer" className="hover:text-pkf-navy">{t.footer.madeBy}</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
