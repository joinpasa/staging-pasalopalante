import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { EASE } from "@/lib/motion";

export interface FilmLightboxProps {
  open: boolean;
  onClose: () => void;
  /** mp4 with sound; it starts playing because the visitor pressed play */
  src: string;
  poster?: string;
  title: string;
  closeLabel: string;
  /** "portrait" for the 9:16 film, "landscape" for 16:9 */
  shape?: "portrait" | "landscape";
}

/**
 * A light lightbox for a film: a bright sky-wash backdrop (never a dark overlay), the video with its controls and
 * sound, Escape or the close button to leave. Scroll is locked while it is open.
 */
export default function FilmLightbox({ open, onClose, src, poster, title, closeLabel, shape = "portrait" }: FilmLightboxProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          data-lenis-prevent
          className="fixed inset-0 z-[80] flex items-center justify-center bg-pkf-sky-wash p-4 md:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="absolute inset-x-0 top-0 brand-strip" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <motion.div
            className={`relative overflow-hidden rounded-[4px] bg-white shadow-[0_40px_80px_-40px_rgba(14,35,75,0.55)] ${
              shape === "portrait" ? "h-[min(86vh,1100px)] aspect-[9/16]" : "w-[min(92vw,1280px)] aspect-video"
            }`}
            initial={{ scale: 0.92, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 10 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <video ref={videoRef} src={src} poster={poster} controls autoPlay playsInline className="h-full w-full bg-white object-contain" />
          </motion.div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="absolute end-4 top-5 grid h-12 w-12 place-items-center rounded-[4px] bg-pkf-magenta text-white transition-transform hover:scale-105 md:end-8 md:top-8"
          >
            <X size={24} aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
