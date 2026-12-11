import { KF_LOGO_COLOUR } from "./config";
import type { FashionCopy } from "./copy";

/*
 * The care label: the four care symbols (drawn once here as paths on a 32 by 32 grid, for the page and the picture),
 * and the picture people save and post (1080 by 1350, the Instagram portrait size), drawn on a canvas in the browser.
 */

/** Wash tub, do not bleach, iron, tumble dry. */
export const CARE_PATHS = [
  "M3 9l3 16h20l3-16M3 11c2.2 2.4 4.3 2.4 6.5 0s4.3-2.4 6.5 0 4.3 2.4 6.5 0 4.3-2.4 6.5 0",
  "M16 4.5L28.5 26.5h-25zM5 5l22 22M27 5L5 27",
  "M3 25h26v-8c0-2.8-1.7-4.5-4.5-4.5H13C7.5 12.5 3.8 17 3 25zM12 12.5V7.5h13",
  "M4.5 4.5h23v23h-23zM16 7.5a8.5 8.5 0 1 0 .01 0zM16 14.5a1.5 1.5 0 1 0 .01 0z",
];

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

export async function drawLabel({ name, count, m }: { name: string; count: number; m: FashionCopy & { locale: string } }): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d")!;
  await Promise.all([document.fonts.load(`400 90px ${SERIF}`), document.fonts.load(`800 40px ${SANS}`), document.fonts.load(`600 30px ${SANS}`)]).catch(() => {});
  const logo = await loadImage(KF_LOGO_COLOUR);

  // the cloth: satin folds in the season's colours, left to right
  const cloth = x.createLinearGradient(0, 0, W, 0);
  const folds = ["#c81355", "#e83a78", "#d81b60", "#b51250", "#e34b5b", "#f37023", "#d95a14", "#ff8f47", "#f37023", "#f8951e", "#fdb813", "#eaa200", "#ffcf52", "#fdb813"];
  folds.forEach((col, i) => cloth.addColorStop(i / (folds.length - 1), col));
  x.fillStyle = cloth;
  x.fillRect(0, 0, W, H);

  // the label
  const lw = 740;
  const lh = 1130;
  const lx = (W - lw) / 2;
  const ly = (H - lh) / 2;
  x.save();
  x.shadowColor = "rgba(14,35,75,.45)";
  x.shadowBlur = 60;
  x.shadowOffsetY = 26;
  x.fillStyle = "#ffffff";
  x.fillRect(lx, ly, lw, lh);
  x.restore();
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
  CARE_PATHS.forEach((d, i) => {
    const yy = ly + 752 + i * 60;
    x.save();
    x.translate(lx + 96, yy - 24);
    x.scale(1.22, 1.22);
    x.strokeStyle = "#0e234b";
    x.lineWidth = 2;
    x.lineJoin = "round";
    x.lineCap = "round";
    x.stroke(new Path2D(d));
    x.restore();
    x.textAlign = "left";
    let s = 29;
    x.font = `600 ${s}px ${SANS}`;
    while (x.measureText(m.label.care[i]).width > lw - 250 && s > 20) x.font = `600 ${--s}px ${SANS}`;
    x.fillText(m.label.care[i], lx + 160, yy + 6);
  });

  x.textAlign = "center";
  x.font = `400 46px ${SERIF}`;
  x.fillText(m.label.foot, cx, ly + 1028);
  x.font = `600 24px ${SANS}`;
  x.fillText(`${m.label.with} LA Fashion Closet`, cx, ly + 1068);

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
