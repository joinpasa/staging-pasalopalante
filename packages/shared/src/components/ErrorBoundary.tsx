import { Component, type ErrorInfo, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  /** the page is about to try again by itself: show the usual loader, not an error */
  retrying: boolean;
}

/**
 * A page that was open before a deploy still points at the old, hashed
 * JavaScript files, which no longer exist once the new build is live. The
 * next navigation that needs one of them fails with one of these messages.
 * That is not a real bug, just a stale tab, so reload to pick up the new
 * build instead of showing an error.
 *
 * The same happens to someone who arrives in the first minute or two after a
 * deploy: the host is still switching over and answers some of the new files
 * with a web page (its fallback for unknown addresses). One reload can land in
 * the same gap, so a page that can't load tries again a few times, waiting a
 * little longer each time. Safari's wording for that case is the last one here.
 */
const STALE_CHUNK = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError|Loading chunk [\w-]+ failed|is not a valid JavaScript MIME type/i;
const RELOAD_KEY = "ppl-stale-chunk-reload";
// The same key, waits and limit are used by the small script in apps/website/index.html, for when the app itself can't start.
const TRIES_KEY = "ppl-stale-chunk-tries";
const WAIT_SECONDS = [1, 3, 6, 10, 15, 20];
const FORGET_TRIES_AFTER = 5 * 60_000;

/** A reload is already on its way, so nothing else needs to act on the same failure. */
let reloading = false;

function isStaleBuildError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
  return STALE_CHUNK.test(message);
}

/**
 * For a page that could not load at all: tries again after 1, 3, 6, 10, 15 and 20 seconds, then gives up so a file
 * that is really missing can never reload the page for ever. True while another try is coming.
 */
export function retryForStaleBuild(error: unknown): boolean {
  if (!isStaleBuildError(error)) return false;
  if (reloading) return true;
  if (navigator.onLine === false) return false; // reloading without a connection would lose the page altogether
  let tries = 0;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(TRIES_KEY) || "{}");
    if (Date.now() - Number(saved.at) < FORGET_TRIES_AFTER) tries = Number(saved.n) || 0;
    if (tries >= WAIT_SECONDS.length) return false;
    window.sessionStorage.setItem(TRIES_KEY, JSON.stringify({ n: tries + 1, at: Date.now() }));
  } catch {
    return false; // can't count the tries, so don't start
  }
  reloading = true;
  window.setTimeout(() => window.location.reload(), WAIT_SECONDS[tries] * 1000);
  return true;
}

/** Reloads the page once per 30 s for a stale-build error. True if it reloaded. */
export function reloadOnceForStaleBuild(error: unknown): boolean {
  if (!isStaleBuildError(error) || navigator.onLine === false) return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 30_000) return false; // already tried: show the normal error screen
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  reloading = true;
  window.location.reload();
  return true;
}

/**
 * Without this, any render-time error anywhere in the tree (a bad value, a
 * third-party library edge case on some phone's browser, a race condition)
 * unmounts the entire app to a blank white screen with no way back short of
 * force-quitting and reopening — which is exactly what a "can't access my
 * QR code" / "the app just doesn't load" report looks like from the outside.
 * This contains that to the one screen and offers a reload instead.
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, retrying: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, retrying: isStaleBuildError(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (retryForStaleBuild(error)) return;
    if (this.state.retrying) this.setState({ retrying: false }); // out of tries: now it is an error
    console.error("Uncaught render error", error, info.componentStack);
  }

  render() {
    if (this.state.retrying) {
      return (
        <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={28} />
        </div>
      );
    }
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-warm-cream px-6 text-center">
          <p className="text-lg font-semibold text-foreground">Something went wrong.</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Give it another try — your account and progress are safe either way.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
