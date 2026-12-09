import { useEffect, useRef } from "react";

/**
 * Instagram's official embed (blockquote + embed.js), so the post plays on our page
 * and Instagram sizes the frame itself. The script is only fetched when this
 * component mounts (the New York City pop-up opens), so homepage visitors who never
 * press the button load nothing from Instagram. If the script is blocked, the
 * blockquote stays a plain link to the post.
 */

const SCRIPT_SRC = "https://www.instagram.com/embed.js";

type Instgrm = { Embeds: { process: () => void } };
declare global {
  interface Window {
    instgrm?: Instgrm;
  }
}

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.instgrm) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("instagram embed script failed"));
    };
    document.body.appendChild(s);
  });
  return loading;
}

export default function InstagramEmbed({ url, fallback }: { url: string; fallback: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    loadScript()
      .then(() => {
        if (live && ref.current) window.instgrm?.Embeds.process();
      })
      .catch(() => {
        /* the blockquote link stays as the fallback */
      });
    return () => {
      live = false;
    };
  }, [url]);

  return (
    <div ref={ref} className="ig-embed mx-auto w-full max-w-[540px]">
      <blockquote
        className="instagram-media"
        data-instgrm-permalink={`${url}?utm_source=ig_embed&utm_campaign=loading`}
        data-instgrm-version="14"
        style={{ background: "#fff", border: 0, margin: 0, maxWidth: 540, minWidth: 280, width: "100%", padding: 0 }}
      >
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[320px] items-center justify-center bg-pkf-sky/10 px-6 text-center text-lg font-extrabold text-pkf-navy underline decoration-2 underline-offset-4"
        >
          {fallback}
        </a>
      </blockquote>
    </div>
  );
}
