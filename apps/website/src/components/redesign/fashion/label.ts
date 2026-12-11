import { KF_LOGO_COLOUR, LAFC_LOGO } from "./config";
import type { FashionCopy } from "./copy";

/*
 * The care label: the four pillars' symbols (drawn once here as paths on a 32 by 32 grid, for the page and the picture),
 * and the picture people save and post (1080 by 1350, the Instagram portrait size), drawn on a canvas in the browser.
 */

/** An eye that sees, two circles making room for each other, an open door, a rising stair. */
export const PILLAR_PATHS = [
  "M3 16c4-6.500 8.500-9.500 13-9.500s9 3 13 9.500c-4 6.500-8.500 9.500-13 9.500S7 22.500 3 16zM16 11.500a4.500 4.500 0 1 0 .01 0z",
  "M12 7.500a8.500 8.500 0 1 0 .01 0zM20 7.500a8.500 8.500 0 1 0 .01 0z",
  "M3 27h26M7 27V5h11v22M18 5l8 4v18M14 16v1.500",
  "M3 28h7v-6.500h7V15h7M24 15V4M18.500 9L24 3.500 29.500 9",
];

/** A clothes hanger on the same grid: the pillars someone has hung in their closet (Pillars.tsx). */
export const HANGER_PATH = "M16 12.5V10.8c0-1.2.8-1.7 1.7-2.1a3 3 0 1 0-4.6-2.7M16 12.5L29 21.4a1.8 1.8 0 0 1-1 3.3H4a1.8 1.8 0 0 1-1-3.3z";

export const pillarName = (p: FashionCopy["pillars"]["list"][number]) => `${p.title1} ${p.title2}`;

/** What the label lists: the pillars someone hung in their closet, or all four if they chose none. */
export function careLines(m: FashionCopy, closet: readonly number[]) {
  return (closet.length ? closet : [0, 1, 2, 3]).map((i) => ({ text: pillarName(m.pillars.list[i]), path: PILLAR_PATHS[i] }));
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

const SANS = '"Montserrat Variable", Montserrat, sans-serif';
const SERIF = '"Instrument Serif", Georgia, serif';

/** Breaks `text` into lines no wider than `max` at the current font. */
function wrap(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && x.measureText(next).width > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

export async function drawLabel({ name, count, closet, m }: { name: string; count: number; closet: readonly number[]; m: FashionCopy & { locale: string } }): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d")!;
  await Promise.all([document.fonts.load(`400 90px ${SERIF}`), document.fonts.load(`800 40px ${SANS}`), document.fonts.load(`600 30px ${SANS}`)]).catch(() => {});
  const [logo, partner] = await Promise.all([loadImage(KF_LOGO_COLOUR), loadImage(LAFC_LOGO)]);

  // the cloth: satin folds in the season's colours, left to right
  const cloth = x.createLinearGradient(0, 0, W, 0);
  const folds = ["#c81355", "#e83a78", "#d81b60", "#b51250", "#e34b5b", "#f37023", "#d95a14", "#ff8f47", "#f37023", "#f8951e", "#fdb813", "#eaa200", "#ffcf52", "#fdb813"];
  folds.forEach((col, i) => cloth.addColorStop(i / (folds.length - 1), col));
  x.fillStyle = cloth;
  x.fillRect(0, 0, W, H);

  // the label
  const lw = 740;
  const lh = 1200;
  const foot = 152; // the black band, LA Fashion Closet's
  const lx = (W - lw) / 2;
  const ly = (H - lh) / 2;
  x.save();
  x.shadowColor = "rgba(14,35,75,.45)";
  x.shadowBlur = 60;
  x.shadowOffsetY = 26;
  x.fillStyle = "#ffffff";
  x.fillRect(lx, ly, lw, lh);
  x.restore();
  x.fillStyle = "#0c0d0f";
  x.fillRect(lx, ly + lh - foot, lw, foot);
  x.strokeStyle = "#d4a574";
  x.lineWidth = 4;
  x.setLineDash([20, 13]);
  x.strokeRect(lx + 24, ly + 24, lw - 48, lh - 48);
  x.setLineDash([]);

  x.textAlign = "center";
  x.fillStyle = "#0e234b";
  const cx = W / 2;
  const logoW = 340;
  x.drawImage(logo, cx - logoW / 2, ly + 78, logoW, (logoW * logo.naturalHeight) / logo.naturalWidth);
  x.font = `600 30px ${SANS}`;
  x.fillText(m.label.by, cx, ly + 258);

  // the name, as large as fits on two lines
  let size = 120;
  let lines: string[] = [];
  for (; size > 46; size -= 4) {
    x.font = `400 ${size}px ${SERIF}`;
    lines = wrap(x, name, lw - 130);
    if (lines.length <= 2 && lines.every((l) => x.measureText(l).width <= lw - 130)) break;
  }
  let ty = ly + 400 - (lines.length * size) / 2 + size * 0.75;
  for (const l of lines.slice(0, 2)) {
    x.fillText(l, cx, ty);
    ty += size;
  }

  x.fillStyle = "#d81b60";
  const n = count.toLocaleString(m.locale);
  for (let ns = 124; ns > 50; ns -= 4) {
    x.font = `850 ${ns}px ${SANS}`;
    if (x.measureText(n).width <= lw - 130) break;
  }
  x.fillText(n, cx, ly + 628);
  x.fillStyle = "#0e234b";
  x.font = `800 36px ${SANS}`;
  x.fillText(count === 1 ? m.label.act : m.label.acts, cx, ly + 684);

  // the care symbols and what they mean
  const care = careLines(m, closet);
  care.forEach(({ text, path }, i) => {
    const yy = ly + 752 + (i + (4 - care.length) / 2) * 60;
    x.save();
    x.translate(lx + 96, yy - 24);
    x.scale(1.22, 1.22);
    x.strokeStyle = "#0e234b";
    x.lineWidth = 2;
    x.lineJoin = "round";
    x.lineCap = "round";
    x.stroke(new Path2D(path));
    x.restore();
    x.textAlign = "left";
    let s = 29;
    x.font = `600 ${s}px ${SANS}`;
    while (x.measureText(text).width > lw - 250 && s > 20) x.font = `600 ${--s}px ${SANS}`;
    x.fillText(text, lx + 160, yy + 6);
  });

  x.textAlign = "center";
  x.font = `400 46px ${SERIF}`;
  x.fillText(m.label.foot, cx, ly + 1016);
  x.fillStyle = "#f4f0e8";
  x.font = `600 22px ${SANS}`;
  x.fillText(m.label.with, cx, ly + lh - foot + 40);
  const pw = 250;
  x.drawImage(partner, cx - pw / 2, ly + lh - foot + 52, pw, (pw * partner.naturalHeight) / partner.naturalWidth);

  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
}

/** Saves the label, through the phone's own share sheet where there is one that takes pictures. */
export async function saveLabel(blob: Blob, text: string) {
  const file = new File([blob], "kindness-is-fashionable.png", { type: "image/png" });
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
