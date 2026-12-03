import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAccountCopy } from "./copy";

const DOWNLOAD_SIZE = 768;
const QUIET = 48;

/** The invite link as a scannable QR code, downloadable as a PNG on white with a quiet margin. */
export default function InviteQrCode({ value, size = 168 }: { value: string; size?: number }) {
  const { t } = useLanguage();
  const { c } = useAccountCopy();
  const wrapRef = useRef<HTMLDivElement>(null);

  async function download() {
    const svg = wrapRef.current?.querySelector("svg");
    if (!svg) return;
    try {
      const svgData = new XMLSerializer().serializeToString(svg);
      const url = URL.createObjectURL(new Blob([svgData], { type: "image/svg+xml;charset=utf-8" }));
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("QR image failed to load"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = DOWNLOAD_SIZE;
      canvas.height = DOWNLOAD_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unsupported");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, DOWNLOAD_SIZE, DOWNLOAD_SIZE);
      ctx.drawImage(img, QUIET, QUIET, DOWNLOAD_SIZE - QUIET * 2, DOWNLOAD_SIZE - QUIET * 2);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = "kindness-forward-invite-qr.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      toast.error(t.account.invitesQrFailed);
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={wrapRef} className="rounded-sm border-[1.5px] border-[#dcecf5] bg-white p-3" style={{ width: size + 26 }}>
        <QRCodeSVG value={value} level="H" marginSize={0} fgColor="#0e234b" bgColor="#ffffff" className="h-auto w-full" title={c.qrTitle} />
      </div>
      <button type="button" onClick={download} className="acc-btn acc-btn-soft acc-btn-sm">
        <Download className="h-4 w-4" aria-hidden="true" />
        {t.account.invitesQrDownload}
      </button>
    </div>
  );
}
