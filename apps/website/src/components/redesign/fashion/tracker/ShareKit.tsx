import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { PAGE_URL } from "../config";

const link = (via: string) => `${PAGE_URL}?utm_source=${via}&utm_medium=partner&utm_campaign=fashion`;

/** A link for each place they post, so the Overview can say which one brought each pledge. */
const LINKS = [
  { via: "lafc-instagram", name: "Instagram", hint: "for your bio and stories" },
  { via: "lafc-website", name: "Your website", hint: "for a button or banner" },
  { via: "lafc-email", name: "Email", hint: "for newsletters and invitations" },
  { via: "lafc-whatsapp", name: "WhatsApp", hint: "for groups and messages" },
  { via: "lafc-linkedin", name: "LinkedIn", hint: "for posts and messages" },
];

const CAPTIONS = [
  {
    name: "To announce it",
    text: `Fashion decides what the world wears next, and this season we hope it's kindness. LA Fashion Closet and Kindness Forward are inviting everyone in our industry to pledge acts of kindness for Global Kindness Season.

Make your pledge at the link in our bio, then pass it to three people in fashion.

#PassKindnessForward @passkindnessforward @joinpasa @te.amo_pr`,
  },
  {
    name: "To invite a brand",
    text: `Hi [name], LA Fashion Closet and Kindness Forward are inviting fashion brands to pledge acts of kindness for Global Kindness Season, which runs until 31 January. It takes about a minute, and we'd love to save [brand] a seat in our front row.

${link("lafc-whatsapp")}`,
  },
  {
    name: "To thank a brand that pledged",
    text: `Thank you, [brand], for taking a seat in our front row with [number] acts of kindness. There's a seat waiting for you too, at the link in our bio.

#PassKindnessForward @passkindnessforward @joinpasa @te.amo_pr`,
  },
];

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast.error("Your browser wouldn't copy that. Please select the words and copy them.");
  }
}

export default function ShareKit() {
  const qr = useRef<HTMLCanvasElement>(null);
  function saveQr() {
    if (!qr.current) return;
    const a = document.createElement("a");
    a.href = qr.current.toDataURL("image/png");
    a.download = "kindness-is-fashionable-qr.png";
    a.click();
  }
  return (
    <div className="ft-kit">
      <section className="ft-panel">
        <h2 className="ft-h">Your links</h2>
        <p className="ft-lede mt-1">Use the one that matches where you're posting, and the Overview will show you which brings the most pledges.</p>
        <ul className="ft-links">
          {LINKS.map((l) => (
            <li key={l.via}>
              <span>
                <strong>{l.name}</strong>
                <span>{l.hint}</span>
              </span>
              <button type="button" className="ft-btn" onClick={() => void copy(link(l.via))}>
                <Copy size={18} aria-hidden="true" />
                Copy<span className="sr-only"> the {l.name} link</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="ft-qr">
          <QRCodeCanvas ref={qr} value={link("lafc-qr")} size={1024} marginSize={4} level="M" fgColor="#0e234b" style={{ width: 148, height: 148 }} title="QR code for the pledge page" />
          <div>
            <strong>QR code</strong>
            <p>For programmes, backstage and the screens at your shows.</p>
            <button type="button" className="ft-btn" onClick={saveQr}>
              <Download size={18} aria-hidden="true" />
              Save the QR code
            </button>
          </div>
        </div>
      </section>
      <section className="ft-panel">
        <h2 className="ft-h">Words you can use</h2>
        <p className="ft-lede mt-1">Change anything you like, and fill in the words in brackets.</p>
        {CAPTIONS.map((k) => (
          <div key={k.name} className="ft-caption">
            <header>
              <strong>{k.name}</strong>
              <button type="button" className="ft-btn" onClick={() => void copy(k.text)}>
                <Copy size={18} aria-hidden="true" />
                Copy<span className="sr-only"> the words {k.name.toLowerCase()}</span>
              </button>
            </header>
            <p>{k.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
