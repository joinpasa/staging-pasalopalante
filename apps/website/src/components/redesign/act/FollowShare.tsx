import { Facebook, Instagram, Link2, Linkedin, MessageCircle, Twitter } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { homeLink } from "@shared/lib/siteHome";
import { useActCopy } from "./copy";

/** The three accounts, in the team's order (11 Dec): @passkindnessforward, @joinpasa, @te.amo_pr. */
export const HANDLES = [
  { handle: "@passkindnessforward", href: "https://www.instagram.com/passkindnessforward" },
  { handle: "@joinpasa", href: "https://www.instagram.com/joinpasa" },
  { handle: "@te.amo_pr", href: "https://www.instagram.com/te.amo_pr" },
];

export function FollowHandles({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2.5 ${className}`}>
      {HANDLES.map((h) => (
        <li key={h.handle}>
          <a href={h.href} target="_blank" rel="noopener noreferrer" className="act-handle">
            <Instagram size={18} aria-hidden="true" />
            {h.handle}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * "Tag 3 friends": plain share links (they only open each network's own share window, nothing is sent from here)
 * and a copy-link button. The link is the pledge page, so the friends land where they can pledge too.
 */
export function TagThree({ url: given, className = "" }: { url?: string; className?: string }) {
  const ac = useActCopy();
  const { lang } = useLanguage();
  const url = given ?? homeLink("/commit", lang);
  const text = ac.sent.tagText;
  const enc = encodeURIComponent;
  const links = [
    { key: "wa", label: "WhatsApp", icon: <MessageCircle size={20} />, href: `https://wa.me/?text=${enc(`${text} ${url}`)}` },
    { key: "fb", label: "Facebook", icon: <Facebook size={20} />, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { key: "x", label: "X", icon: <Twitter size={20} />, href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}` },
    { key: "in", label: "LinkedIn", icon: <Linkedin size={20} />, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
  ];
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast.success(ac.sent.copied);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }
  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {links.map((l) => (
        <a key={l.key} href={l.href} target="_blank" rel="noopener noreferrer" className="act-social" aria-label={l.label} title={l.label}>
          {l.icon}
        </a>
      ))}
      <button type="button" onClick={copy} className="act-handle">
        <Link2 size={18} aria-hidden="true" />
        {ac.sent.copy}
      </button>
    </div>
  );
}
