import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Instagram, Play, X } from "lucide-react";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { EASE, gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";
import { loop, pt, type Anchor } from "@/lib/ribbon";
import { useHomeCopy } from "./copy";
import { HANDLES } from "./socials";
import { Magnetic, RiseHeadline, useScrub, useScrubEach } from "./motion";
import {
  ACCOUNT_TONE,
  ANTHEM,
  FILMS,
  POSTS,
  RAIL,
  filmFiles,
  formatLength,
  pickLang,
  useOurVideosCopy,
  type FilmId,
  type Lang,
  type OurVideosCopy,
} from "./our-videos";
import "./our-videos.css";

/**
 * "This is what kindness looks like": our films and posts on the homepage (9 Dec 2026). Simone: "I want the side
 * scrolling thing with our contents back, or not even side scrolling, just a place with some of our vids and contents
 * etc. Make it look amazing." It replaces the old world strip, and sits between the 21 December call to action and
 * "Now it's your turn", as the proof before the ask.
 *
 * - The featured film (the gratitude film, posted 27 Nov) big on the right, laid on a gold block with two stills from
 *   it; the visitor's language first, with an English / Español choice; it opens with sound in a light lightbox.
 * - A rail of reels and real moments that you swipe on a phone, drag or arrow through on a computer, and that glides
 *   sideways with the page scroll on a computer (never pinned, so it never holds the page). One 3D ribbon weaves
 *   behind it, its loop passing under the rail.
 * - Six of our recent posts, fanned out like prints on a table, linking to the account each went out on.
 * - Follow us: the three accounts in Chin's order.
 *
 * Videos: nothing downloads until a tile is near the screen; at most two muted previews play at once (one on a
 * phone), and they pause when they leave. Reduced motion shows covers and the finished layout.
 */

/* ================================================================== who may play */

type Slot = { el: HTMLElement; ratio: number; on: boolean; set: (on: boolean) => void };
const slots = new Map<Element, Slot>();
let playIo: IntersectionObserver | null = null;
let suspended = false;

/** pick the most visible previews (closest to the middle of the screen on a tie) and let only those play */
function decide() {
  if (typeof window === "undefined") return;
  const max = window.innerWidth < 768 ? 1 : 2;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const ranked = [...slots.values()]
    .filter((s) => !suspended && s.ratio >= 0.55)
    .map((s) => {
      const r = s.el.getBoundingClientRect();
      return { s, bucket: Math.round(s.ratio * 5), d: Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy) };
    })
    .sort((a, b) => b.bucket - a.bucket || a.d - b.d)
    .slice(0, max)
    .map((x) => x.s);
  for (const s of slots.values()) {
    const on = ranked.includes(s);
    if (on !== s.on) {
      s.on = on;
      s.set(on);
    }
  }
}

function getPlayIo() {
  if (!playIo) {
    playIo = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const s = slots.get(e.target);
          if (s) s.ratio = e.isIntersecting ? e.intersectionRatio : 0;
        }
        decide();
      },
      { threshold: [0, 0.25, 0.45, 0.55, 0.7, 0.85, 1] },
    );
  }
  return playIo;
}

/** true while this element is one of the (at most two) previews allowed to play */
function usePlaySlot(ref: RefObject<HTMLElement>, enabled: boolean): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const slot: Slot = { el, ratio: 0, on: false, set: setOn };
    slots.set(el, slot);
    const io = getPlayIo();
    io.observe(el);
    return () => {
      io.unobserve(el);
      slots.delete(el);
      setOn(false);
      decide();
    };
  }, [ref, enabled]);
  return on;
}

/** true once the element has come within `margin` of the screen (then stays true) */
function useNear(ref: RefObject<HTMLElement>, margin = "400px 900px"): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}

/**
 * A muted preview loop. The file only loads when near the screen (preload none), it plays only while it holds one of
 * the play slots, and reduced motion gets the still.
 */
function PreviewVideo({ src, poster, still, label, position = "50% 50%", className = "" }: { src: string; poster: string; still?: string; label: string; position?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const near = useNear(ref as RefObject<HTMLElement>);
  const on = usePlaySlot(ref as RefObject<HTMLElement>, !reduce);

  useEffect(() => {
    const v = ref.current;
    if (!v || reduce) return;
    if (on && near) v.play().catch(() => {});
    else v.pause();
  }, [on, near, reduce, src]);

  if (reduce) return <img src={still ?? poster} alt={label} loading="lazy" decoding="async" className={`ov-fill ${className}`} style={{ objectPosition: position }} />;
  return (
    <video
      ref={ref}
      className={className}
      style={{ objectPosition: position }}
      src={near ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      disablePictureInPicture
    />
  );
}

/* ================================================================== the lightbox */

type Opened = { kind: "film"; id: FilmId; lang: Lang } | { kind: "youtube" };

function Lightbox({ opened, onClose, c }: { opened: Opened | null; onClose: () => void; c: OurVideosCopy }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const resumeAt = useRef(0);
  // a fresh lightbox for each opening (keyed by the section), so the first frame already has the right language
  const [lang, setLang] = useState<Lang>(() => (opened?.kind === "film" ? opened.lang : "en"));

  useEffect(() => {
    if (!opened) return;
    const opener = document.activeElement as HTMLElement | null;
    suspended = true;
    decide();
    const html = document.documentElement;
    const prev = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      // keep the focus inside the dialog
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>("button, a[href], video[controls], iframe")].filter((el) => !el.hasAttribute("disabled"));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = prev[0];
      document.body.style.overflow = prev[1];
      suspended = false;
      decide();
      opener?.focus?.({ preventScroll: true });
    };
  }, [opened, onClose]);

  if (typeof document === "undefined") return null;

  const film = opened?.kind === "film" ? FILMS[opened.id] : null;
  const files = film ? filmFiles(film.id, lang) : null;
  const words = opened ? (opened.kind === "film" ? c.films[opened.id] : c.films.anthem) : null;
  const length = film ? formatLength(c, film.seconds[lang] ?? 0) : formatLength(c, ANTHEM.seconds);
  const handle = film ? film.account[lang] : ANTHEM.account;

  const switchLang = (l: Lang) => {
    if (l === lang) return;
    resumeAt.current = videoRef.current?.currentTime ?? 0;
    setLang(l);
  };

  return createPortal(
    <AnimatePresence>
      {opened && words && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={words.title}
          data-lenis-prevent
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-y-auto overscroll-contain bg-white px-4 pb-6 pt-20 md:pt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="absolute inset-x-0 top-0 brand-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={c.lightbox.close}
            className="absolute end-3 top-4 z-[2] grid h-14 w-14 place-items-center rounded-[4px] bg-pkf-magenta text-white transition-transform hover:scale-105 md:end-8 md:top-8"
          >
            <X size={28} aria-hidden="true" />
          </button>

          <motion.div
            className="flex flex-col items-center"
            initial={{ y: 26, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 10, scale: 0.98 }}
            transition={{ duration: 0.55, ease: EASE }}
            onClick={(e) => e.target === e.currentTarget && onClose()}
          >
            <div className={`relative overflow-hidden rounded-[4px] bg-pkf-sky-wash shadow-[0_40px_80px_-40px_rgba(14,35,75,0.55)] ${film ? "ov-box-portrait" : "ov-box-landscape"}`}>
              {film && files ? (
                <video
                  ref={videoRef}
                  key={files.src}
                  src={files.src}
                  poster={files.cover}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full bg-pkf-sky-wash object-contain"
                  onLoadedMetadata={(e) => {
                    if (resumeAt.current > 0) e.currentTarget.currentTime = resumeAt.current;
                  }}
                />
              ) : (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${ANTHEM.youtubeId}?autoplay=1&playsinline=1&rel=0`}
                  title={c.lightbox.youtubeTitle}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              )}
            </div>

            <div className="mt-4 flex w-full max-w-[640px] flex-wrap items-center justify-center gap-x-5 gap-y-3 text-pkf-navy">
              <p className="text-center text-base font-extrabold md:text-lg">
                {words.title}
                <span className="font-semibold"> · {length}</span>
              </p>
              {film && film.langs.length > 1 && (
                <div className="ov-lang" role="group" aria-label={c.langLabel}>
                  {film.langs.map((l) => (
                    <button key={l} type="button" aria-pressed={lang === l} onClick={() => switchLang(l)} lang={l}>
                      {c.langNames[l]}
                    </button>
                  ))}
                </div>
              )}
              {handle && (
                <a
                  href={`https://www.instagram.com/${handle.slice(1)}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center gap-2 text-base font-bold underline decoration-pkf-sky decoration-2 underline-offset-[5px] hover:decoration-pkf-magenta"
                >
                  <Instagram size={18} className="text-pkf-magenta" aria-hidden="true" />
                  {c.lightbox.onInstagram.replace("{handle}", handle)}
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ================================================================== the featured film */

function Featured({ c, visitor, onOpen }: { c: OurVideosCopy; visitor: Lang; onOpen: (o: Opened) => void }) {
  const film = FILMS.gratitude;
  const [lang, setLang] = useState<Lang>(() => pickLang(film.langs, visitor));
  useEffect(() => setLang(pickLang(film.langs, visitor)), [visitor, film.langs]);
  const files = filmFiles("gratitude", lang);
  const stageRef = useRef<HTMLDivElement>(null);
  const words = c.films.gratitude;
  const length = formatLength(c, film.seconds[lang] ?? 47);
  const open = () => onOpen({ kind: "film", id: "gratitude", lang });

  // one moment: the frame settles and the film wipes up into it, the gold block rises, the stills slide out from behind
  useScrub(
    stageRef,
    (tl, q) => {
      tl.fromTo(q("[data-ov-frame]"), { scale: 0.9, y: 50 }, { scale: 1, y: 0 }, 0)
        .fromTo(q("[data-ov-media]"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0.05)
        .fromTo(q("[data-ov-block]"), { scaleY: 0.15 }, { scaleY: 1 }, 0)
        .fromTo(q("[data-ov-still='a']"), { xPercent: 70, rotate: 2 }, { xPercent: 0, rotate: -6 }, 0.1)
        .fromTo(q("[data-ov-still='b']"), { xPercent: 80, rotate: -2 }, { xPercent: 0, rotate: 5 }, 0.2);
    },
    { start: "top 92%", end: "top 28%" },
  );

  const chooser = (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-base font-bold">{c.langLabel}</span>
      <div className="ov-lang" role="group" aria-label={c.langLabel}>
        {film.langs.map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l}>
            {c.langNames[l]}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-5 md:px-10 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-14">
      {/* the words: the section's headline, then the film */}
      <div className="lg:col-span-6 xl:col-span-5">
        <RiseHeadline
          className="display-xl max-w-[12ch]"
          lines={[
            { className: "hl-light", segs: [{ text: c.line1 }] },
            { className: "hl-heavy", segs: [{ text: c.line2 }] },
          ]}
        />
        <p className="mt-6 max-w-[44ch] text-lg font-semibold leading-relaxed md:text-xl">{c.body}</p>

        <div className="mt-10 hidden border-t-2 border-pkf-navy pt-8 lg:block">
          <FilmWords c={c} />
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Magnetic>
              <button type="button" onClick={open} className="btn-pkf btn-pkf--xl">
                <Play size={22} fill="currentColor" aria-hidden="true" />
                {c.featured.watch}
              </button>
            </Magnetic>
            {chooser}
          </div>
        </div>
      </div>

      {/* the stage: gold block, two stills from the film behind, the film in front */}
      <div ref={stageRef} className="ov-stage h-[calc(min(68vw,340px)*16/9)] md:h-[600px] lg:col-span-6 lg:h-[min(84vh,820px)] lg:min-h-[640px] xl:col-span-7">
        <div data-ov-block className="ov-block right-0 top-[7%] h-[88%] w-[58%] origin-bottom rotate-[2.2deg] bg-pkf-gold md:right-[12%] md:w-[46%] lg:right-[4%] lg:w-[60%]" aria-hidden="true" />
        <div data-ov-still="a" className="ov-still left-0 top-[9%] w-[36%] -rotate-6 md:left-[3%] md:w-[24%] lg:left-[1%] lg:w-[31%]">
          <img src="/videos/gratitude-still-grandma.webp" alt={c.featured.stillGrandma} loading="lazy" decoding="async" />
        </div>
        <div data-ov-still="b" className="ov-still bottom-[5%] left-[6%] hidden w-[27%] rotate-[5deg] md:left-[7%] md:block md:w-[22%] lg:left-[7%] lg:w-[27%]">
          <img src="/videos/gratitude-still-neighbour.webp" alt={c.featured.stillNeighbour} loading="lazy" decoding="async" />
        </div>
        <div data-ov-frame className="ov-frame absolute right-[1%] top-0 h-full md:right-[calc(50%-170px)] lg:right-[13%]">
          <button type="button" onClick={open} className="group absolute inset-0 h-full w-full text-start" aria-label={`${c.play}: ${words.title}, ${length}`}>
            <div data-ov-media className="absolute inset-0">
              <PreviewVideo src={files.loop} poster={files.poster} still={files.cover} label={words.title} className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]" />
            </div>
            <span className="absolute bottom-4 start-4 flex items-end gap-3 md:bottom-5 md:start-5">
              <span className="ov-play h-16 w-16 group-hover:scale-110 md:h-20 md:w-20">
                <Play size={30} className="ms-1" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="tag-bar tag-bar--white mb-1 text-base font-extrabold">{length}</span>
            </span>
          </button>
        </div>
      </div>

      {/* phones and tablets: the film's words and buttons under the stage */}
      <div className="lg:hidden">
        <FilmWords c={c} />
        <div className="mt-7 flex flex-col items-start gap-4">
          <button type="button" onClick={open} className="btn-pkf btn-pkf--xl">
            <Play size={22} fill="currentColor" aria-hidden="true" />
            {c.featured.watch}
          </button>
          {chooser}
        </div>
      </div>
    </div>
  );
}

function FilmWords({ c }: { c: OurVideosCopy }) {
  return (
    <>
      <p className="tag-bar tag-bar--gold tag-tilt-l text-base font-extrabold md:text-lg">{c.featured.tag}</p>
      <RiseHeadline
        as="h3"
        className="display-md mt-5"
        lines={[
          { className: "hl-light", segs: [{ text: c.featured.line1 }] },
          { className: "hl-heavy", segs: [{ text: c.featured.line2 }] },
        ]}
      />
      <p className="mt-4 max-w-[46ch] text-lg font-semibold leading-relaxed">{c.featured.body}</p>
    </>
  );
}

/* ================================================================== the rail */

// The ribbon behind the rail, in fractions of the rail and the empty band under it (yb = the cards' bottom edge):
// in from the left side behind the cards, down under the rail, one loop centred on the cards' bottom edge (a loop
// enters and leaves at the bottom of its ring, so only its lower half shows, under the cards), then back up behind
// the cards and off the right side. Nothing in the band but the ribbon, so it never crosses words or faces.
const weave = (yb: number, wide: boolean): Anchor[] =>
  wide ? [pt(-0.06, yb * 0.6), loop(0.36, yb), pt(1.08, yb * 0.6)] : [pt(-0.14, yb * 0.6), loop(0.5, yb), pt(1.16, yb * 0.6)];

function useWide(query = "(min-width: 768px)") {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return wide;
}

function Rail({ c, visitor, onOpen }: { c: OurVideosCopy; visitor: Lang; onOpen: (o: Opened) => void }) {
  const home = useHomeCopy().strip;
  const blockRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const manual = useRef(false);
  const [ends, setEnds] = useState({ start: true, end: false });
  const wide = useWide();
  const weaveRef = useRef<HTMLDivElement>(null);
  const [yb, setYb] = useState(0.7);

  // where the cards' bottom edge sits in the ribbon's box (layout sizes, so the cards' scroll motion doesn't count)
  useEffect(() => {
    const box = weaveRef.current;
    const rail = railRef.current;
    if (!box || !rail) return;
    const measure = () => {
      const card = rail.firstElementChild as HTMLElement | null;
      if (!card || !box.offsetHeight) return;
      const bottom = rail.offsetTop + card.offsetTop + card.offsetHeight;
      const f = Math.round((bottom / box.offsetHeight) * 100) / 100;
      setYb((v) => (v === f ? v : f));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // the position bar and the arrows' ends follow the rail
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = rail.scrollWidth - rail.clientWidth;
      const p = max > 0 ? rail.scrollLeft / max : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0.04, p)})`;
      setEnds((e) => {
        const next = { start: rail.scrollLeft < 8, end: rail.scrollLeft > max - 8 };
        return e.start === next.start && e.end === next.end ? e : next;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    rail.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      rail.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // drag with a mouse (touch already swipes natively); a drag never counts as a click on a film
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let down = false;
    let moved = false;
    let x0 = 0;
    let s0 = 0;
    let id = -1;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true;
      moved = false;
      x0 = e.clientX;
      s0 = rail.scrollLeft;
      id = e.pointerId;
      manual.current = true;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        rail.classList.add("is-dragging");
        rail.setPointerCapture?.(id);
      }
      if (moved) rail.scrollLeft = s0 - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      rail.classList.remove("is-dragging");
      if (rail.hasPointerCapture?.(id)) rail.releasePointerCapture(id);
    };
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) manual.current = true;
    };
    const onKey = () => {
      manual.current = true;
    };
    rail.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    rail.addEventListener("click", onClick, true);
    rail.addEventListener("wheel", onWheel, { passive: true });
    rail.addEventListener("keydown", onKey);
    rail.addEventListener("touchstart", onKey, { passive: true });
    return () => {
      rail.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      rail.removeEventListener("click", onClick, true);
      rail.removeEventListener("wheel", onWheel);
      rail.removeEventListener("keydown", onKey);
      rail.removeEventListener("touchstart", onKey);
    };
  }, []);

  // on a computer the rail glides sideways while the page scrolls past it (never pinned). Once someone drags, swipes,
  // presses an arrow or uses the keys, it is theirs until it leaves the screen.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const st = ScrollTrigger.create({
        trigger: rail,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          if (manual.current) return;
          const max = rail.scrollWidth - rail.clientWidth;
          const travel = (self.end - self.start) * 0.8;
          const reach = Math.min(max, travel * 1.25);
          // starts once the whole row is on screen, so the first film is seen whole before it moves
          const p = gsap.utils.clamp(0, 1, (self.progress - 0.22) / 0.7);
          rail.scrollLeft = reach * p;
        },
        onLeave: () => {
          manual.current = false;
        },
        onLeaveBack: () => {
          manual.current = false;
        },
      });
      return () => st.kill();
    });
    return () => mm.revert();
  }, []);

  // the cards rise into the row like a wave as it comes up the screen
  useScrubEach(blockRef, "[data-ov-card]", { y: 90, rotate: -2.5 }, { y: 0, rotate: 0 }, { start: "top 100%", end: "top 72%" });

  const go = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    manual.current = true;
    rail.scrollBy({ left: dir * rail.clientWidth * 0.75, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <div ref={blockRef} className="relative mt-20 md:mt-28 lg:mt-32">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 md:px-10 lg:px-14">
        <div>
          <h3 className="text-[1.9rem] font-extrabold leading-tight tracking-[-0.02em] md:text-[2.4rem]">{c.rail.title}</h3>
          <p className="mt-1 text-base font-semibold">
            <span className="[@media(pointer:fine)]:hidden">{c.rail.hintTouch}</span>
            <span className="hidden [@media(pointer:fine)]:inline">{c.rail.hintMouse}</span>
          </p>
        </div>
        <div className="flex items-center gap-5">
          <div className="ov-progress hidden w-[180px] md:block lg:w-[260px]" aria-hidden="true">
            <span ref={barRef} />
          </div>
          <div className="hidden gap-3 md:flex">
            <button type="button" className="ov-arrow" onClick={() => go(-1)} disabled={ends.start} aria-label={c.rail.prev}>
              <ArrowLeft size={24} aria-hidden="true" />
            </button>
            <button type="button" className="ov-arrow" onClick={() => go(1)} disabled={ends.end} aria-label={c.rail.next}>
              <ArrowRight size={24} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div ref={weaveRef} className="relative mt-4 md:mt-6">
        {/* the one ribbon: behind the rail, never inside its scroll box (which would cut it flat) */}
        <SectionRibbon
          key={wide ? "wide" : "narrow"}
          anchors={weave(yb, wide)}
          tone="sunset"
          wmin={52}
          wmax={60}
          tip={260}
          px={60}
          pxSmall={28}
          scrub
          scrubStart="top 80%"
          scrubEnd="bottom 75%"
          className="z-0"
        />

        <ul ref={railRef} className="ov-rail relative z-[1]" tabIndex={0} role="list" aria-label={c.rail.label} data-lenis-prevent-horizontal>
          {RAIL.map((item, i) => {
            if (item.kind === "film") {
              const film = FILMS[item.id];
              const l = pickLang(film.langs, visitor);
              const f = filmFiles(item.id, l);
              const w = c.films[item.id];
              const length = formatLength(c, film.seconds[l] ?? 0);
              const meta = !film.langs.includes(visitor) ? `${length} · ${c.inEnglish}` : length;
              return (
                <li key={i} data-ov-card className="ov-card ov-card--reel">
                  <button type="button" className="group absolute inset-0 h-full w-full text-start" onClick={() => onOpen({ kind: "film", id: item.id, lang: l })} aria-label={`${c.play}: ${w.title}, ${meta}`}>
                    <PreviewVideo src={f.loop} poster={f.poster} still={f.cover} label={w.title} className="ov-zoom" />
                    <ReelCaption title={w.title} sub={w.sub} meta={meta} />
                  </button>
                </li>
              );
            }
            if (item.kind === "youtube") {
              const f = filmFiles("anthem", "es");
              const w = c.films.anthem;
              const meta = `${c.onYouTube} · ${formatLength(c, ANTHEM.seconds)}`;
              return (
                <li key={i} data-ov-card className="ov-card ov-card--reel">
                  <button type="button" className="group absolute inset-0 h-full w-full text-start" onClick={() => onOpen({ kind: "youtube" })} aria-label={`${c.play}: ${w.title}, ${meta}`}>
                    <PreviewVideo src={f.loop} poster={f.poster} label={w.title} className="ov-zoom" />
                    <ReelCaption title={w.title} sub={w.sub} meta={meta} />
                  </button>
                </li>
              );
            }
            if (item.kind === "moment") {
              const m = home.clips[item.key];
              return (
                <li key={i} data-ov-card className="ov-card ov-card--moment">
                  <figure className="absolute inset-0 m-0">
                    <PreviewVideo src={`/home/video/${item.file}.mp4`} poster={`/home/video/${item.file}.webp`} label={`${m.caption}, ${m.place}`} position={item.position} />
                    <figcaption className="pointer-events-none absolute bottom-3 start-3 flex flex-col items-start gap-1.5 md:bottom-4 md:start-4">
                      <span className={`tag-bar ${i % 2 ? "tag-bar--magenta" : "tag-bar--gold"} text-base font-extrabold`}>{m.place}</span>
                      <span className="tag-bar tag-bar--white text-base font-bold">{m.caption}</span>
                    </figcaption>
                  </figure>
                </li>
              );
            }
            const handle = visitor === "es" ? "@joinpasa" : "@passkindnessforward";
            return (
              <li key={i} data-ov-card className="ov-card ov-card--reel !bg-pkf-sky">
                <a
                  href={`https://www.instagram.com/${handle.slice(1)}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col justify-between p-6 text-pkf-navy md:p-7"
                >
                  <span className="flex flex-col items-start gap-3">
                    <Instagram size={40} aria-hidden="true" />
                    <span className="text-lg font-extrabold">{handle}</span>
                  </span>
                  <span>
                    <span className="block text-[1.9rem] font-extrabold leading-[1.05] tracking-[-0.02em]">{c.rail.endTitle}</span>
                    <span className="mt-3 block text-base font-semibold leading-snug">{c.rail.endBody}</span>
                    <span className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-[4px] bg-white px-4 text-base font-extrabold">
                      {c.rail.endCta}
                      <ArrowUpRight size={20} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        {/* room under the rail for the lower half of the ribbon's loop (nothing here but the ribbon) */}
        <div className="h-[80px] md:h-[164px]" aria-hidden="true" />
      </div>
    </div>
  );
}

function ReelCaption({ title, sub, meta }: { title: string; sub: string; meta: string }) {
  return (
    <span className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-start gap-1.5 md:inset-x-4 md:bottom-4">
      <span className="ov-play mb-1.5 h-14 w-14">
        <Play size={26} className="ms-1" fill="currentColor" aria-hidden="true" />
      </span>
      <span className="tag-bar tag-bar--white text-[1.05rem] font-extrabold leading-tight">{title}</span>
      <span className="tag-bar tag-bar--gold text-base font-bold">{meta}</span>
      <span className="sr-only">{sub}</span>
    </span>
  );
}

/* ================================================================== the posts */

/** short names under the posts (a handle as long as @passkindnessforward doesn't fit under a post on a computer) */
const ACCOUNT_NAME: Record<string, string> = Object.fromEntries(HANDLES.map((h) => [h.handle, h.name]));

const POST_LAYOUT = [
  { r: -4, y: 18 },
  { r: 3, y: -10 },
  { r: -2, y: 26 },
  { r: 4, y: -4 },
  { r: -3, y: 14 },
  { r: 2.5, y: -14 },
];

function Feed({ c, visitor }: { c: OurVideosCopy; visitor: Lang }) {
  const ref = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLUListElement>(null);

  // on a computer the six posts start as one stack in the middle and deal out along the row as you scroll
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const items = [...row.querySelectorAll<HTMLElement>("[data-ov-post]")]; // the list items (the links only lift on hover)
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 95%", end: "top 40%", scrub: 0.6, invalidateOnRefresh: true } });
      items.forEach((el, i) => {
        const mid = (items.length - 1) / 2;
        tl.fromTo(
          el,
          { xPercent: (mid - i) * 92, y: 70, rotate: (i - mid) * 7 },
          { xPercent: 0, y: POST_LAYOUT[i % POST_LAYOUT.length].y, rotate: POST_LAYOUT[i % POST_LAYOUT.length].r, ease: "power2.out" },
          0,
        );
      });
      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    });
    return () => mm.revert();
  }, []);

  useScrubEach(ref, "[data-ov-post-sm]", { y: 50, rotate: 0 }, { y: 0 }, { media: "(max-width: 1023px)" });

  return (
    <div ref={ref} className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <RiseHeadline
          as="h3"
          className="display-lg"
          lines={[
            { className: "hl-light", segs: [{ text: c.feed.line1 }] },
            { className: "hl-heavy", segs: [{ text: c.feed.line2 }] },
          ]}
        />
        <p className="max-w-[40ch] text-lg font-semibold leading-relaxed">{c.feed.body}</p>
      </div>

      <ul ref={rowRef} className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:mt-14 lg:grid-cols-6 lg:gap-x-6" role="list">
        {POSTS.map((p, i) => {
          const post = p[visitor];
          const lay = POST_LAYOUT[i % POST_LAYOUT.length];
          return (
            // a phone shows four (two rows), so the feed doesn't stall the scroll; the follow buttons below lead to the rest
            <li key={post.file} data-ov-post className={`relative ${i >= 4 ? "max-md:hidden" : ""}`} style={{ zIndex: i % 2 ? 2 : 1, transform: `translateY(${lay.y}px) rotate(${lay.r}deg)` }}>
              <a
                href={`https://www.instagram.com/${post.account.slice(1)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="ov-post group"
                aria-label={`${post.alt[visitor]} ${c.feed.open.replace("{handle}", post.account)}`}
              >
                <span data-ov-post-sm className="block">
                  <span className="ov-post__img block">
                    <img
                      src={`/feed/${post.file}-480.webp`}
                      srcSet={`/feed/${post.file}-480.webp 480w, /feed/${post.file}-860.webp 860w`}
                      sizes="(min-width: 1024px) 240px, (min-width: 768px) 30vw, 46vw"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={480}
                      height={600}
                    />
                  </span>
                  <span className="mt-3 flex items-start gap-1.5 px-1 text-base font-extrabold leading-snug">
                    <Instagram size={16} className="mt-[3px] hidden shrink-0 text-pkf-magenta md:block" aria-hidden="true" />
                    <span className="underline decoration-pkf-sky decoration-2 underline-offset-[4px] group-hover:decoration-pkf-magenta">{ACCOUNT_NAME[post.account] ?? post.account}</span>
                  </span>
                  <span className="block px-1 text-base font-semibold">{post.date[visitor]}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ================================================================== follow us */

function Follow({ c }: { c: OurVideosCopy }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrubEach(ref, "[data-ov-follow]", { x: 120, rotate: 0 }, { x: 0 }, { start: "top 100%", end: "top 70%" });
  return (
    <div ref={ref} className="mx-auto mt-24 grid max-w-[1440px] grid-cols-1 gap-10 px-5 md:mt-32 md:px-10 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-14">
      <div className="lg:col-span-5">
        <RiseHeadline
          as="h3"
          className="display-lg"
          lines={[
            { className: "hl-heavy", segs: [{ text: c.follow.line1 }] },
            { className: "hl-light", segs: [{ text: c.follow.line2 }] },
          ]}
        />
        <p className="mt-5 max-w-[42ch] text-lg font-semibold leading-relaxed md:text-xl">{c.follow.body}</p>
      </div>
      <ul className="grid min-w-0 grid-cols-1 gap-4 lg:col-span-7" role="list">
        {HANDLES.map((h) => (
          <li key={h.handle} data-ov-follow>
            <a
              href={h.href}
              target="_blank"
              rel="noopener noreferrer"
              className="ov-follow px-5 py-5 md:px-7"
              style={{ background: ACCOUNT_TONE[h.handle] ?? "#00a3e0" }}
              aria-label={`${c.follow.follow} ${h.handle}, ${h.name}`}
            >
              <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-[4px] bg-white sm:grid md:h-14 md:w-14" aria-hidden="true">
                <Instagram size={26} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[1.1rem] font-extrabold leading-tight tracking-[-0.01em] [overflow-wrap:anywhere] sm:text-[1.25rem] md:text-[1.6rem]">{h.handle}</span>
                <span className="mt-1 block text-base font-semibold leading-snug">{c.follow.roles[h.handle]}</span>
              </span>
              <span className="hidden min-h-[48px] shrink-0 items-center gap-1.5 rounded-[4px] bg-white px-4 text-base font-extrabold sm:inline-flex">
                {c.follow.follow}
                <ArrowUpRight size={20} className="ov-follow__go" aria-hidden="true" />
              </span>
              <Instagram size={26} className="shrink-0 self-start sm:hidden" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ================================================================== the section */

export default function OurVideos() {
  const { c, lang } = useOurVideosCopy();
  const [opened, setOpened] = useState<Opened | null>(null);
  const [session, setSession] = useState(0);
  const open = useCallback((o: Opened) => {
    setSession((n) => n + 1);
    setOpened(o);
  }, []);
  const close = useCallback(() => setOpened(null), []);

  return (
    <section id="watch" aria-label={`${c.line1} ${c.line2}`} className="ov relative scroll-mt-[72px] overflow-hidden bg-white pb-24 pt-20 text-pkf-navy md:pb-32 md:pt-28">
      <Featured c={c} visitor={lang} onOpen={open} />
      <Rail c={c} visitor={lang} onOpen={open} />
      <Feed c={c} visitor={lang} />
      <Follow c={c} />
      <Lightbox key={session} opened={opened} onClose={close} c={c} />
    </section>
  );
}

