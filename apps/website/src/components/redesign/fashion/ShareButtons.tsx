import { Facebook, Link2, Linkedin, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { PAGE_URL } from "./config";
import { useFashionCopy } from "./copy";

/** X's own mark (the icon set still has the old bird). */
const X = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z" />
  </svg>
);

/** Plain share links: each only opens that network's own share window, and nothing is sent from here. */
export default function ShareButtons({ className = "" }: { className?: string }) {
  const m = useFashionCopy();
  const enc = encodeURIComponent;
  const url = (via: string) => `${PAGE_URL}?utm_source=${via}&utm_medium=share&utm_campaign=fashion`;
  const links = [
    { label: "WhatsApp", icon: <MessageCircle size={22} />, href: `https://wa.me/?text=${enc(`${m.share.text} ${url("whatsapp")}`)}` },
    { label: "LinkedIn", icon: <Linkedin size={22} />, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url("linkedin"))}` },
    { label: "Facebook", icon: <Facebook size={22} />, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url("facebook"))}` },
    { label: "X", icon: <X />, href: `https://twitter.com/intent/tweet?text=${enc(m.share.text)}&url=${enc(url("x"))}` },
  ];
  async function copy() {
    try {
      await navigator.clipboard.writeText(url("link"));
      toast.success(m.share.copied);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label} className="fk-share">
          {l.icon}
        </a>
      ))}
      <button type="button" className="fk-share fk-share--wide" onClick={() => void copy()}>
        <Link2 size={20} aria-hidden="true" />
        {m.share.copy}
      </button>
    </div>
  );
}
