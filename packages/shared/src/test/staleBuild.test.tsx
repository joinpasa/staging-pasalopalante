import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CHROME = new TypeError("Failed to fetch dynamically imported module: https://pasalopalante.com/assets/ContactPage-x.js");
const SAFARI = new TypeError("'text/html' is not a valid JavaScript MIME type.");
const FIREFOX = new TypeError("error loading dynamically imported module: https://pasalopalante.com/assets/ContactPage-x.js");
const ERROR_TEXT = "Something went wrong.";

const reload = vi.fn();

/** A fresh page load: the module's own memory is gone, sessionStorage stays. */
async function openPage(error: Error | null) {
  cleanup();
  vi.resetModules();
  const { default: ErrorBoundary } = await import("@shared/components/ErrorBoundary");
  const Page = () => {
    if (error) throw error;
    return <p>The page</p>;
  };
  render(
    <ErrorBoundary>
      <Page />
    </ErrorBoundary>,
  );
}

describe("a page that can't load right after a deploy", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("location", { ...window.location, reload });
    sessionStorage.clear();
    reload.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each([
    ["Chrome", CHROME],
    ["Safari", SAFARI],
    ["Firefox", FIREFOX],
  ])("shows the loader and reloads by itself (%s)", async (_name, error) => {
    await openPage(error);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByText(ERROR_TEXT)).toBeNull();
    expect(reload).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1000));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("waits longer each time, then stops and shows the error", async () => {
    for (const seconds of [1, 3, 6, 10, 15, 20]) {
      reload.mockClear();
      await openPage(CHROME);
      expect(screen.queryByText(ERROR_TEXT)).toBeNull();
      act(() => void vi.advanceTimersByTime(seconds * 1000 - 1));
      expect(reload).not.toHaveBeenCalled();
      act(() => void vi.advanceTimersByTime(1));
      expect(reload).toHaveBeenCalledTimes(1);
    }
    reload.mockClear();
    await openPage(CHROME);
    expect(screen.getByText(ERROR_TEXT)).toBeTruthy();
    act(() => void vi.advanceTimersByTime(60_000));
    expect(reload).not.toHaveBeenCalled();
  });

  it("starts counting again after five quiet minutes", async () => {
    sessionStorage.setItem("ppl-stale-chunk-tries", JSON.stringify({ n: 6, at: Date.now() - 5 * 60_000 - 1 }));
    await openPage(CHROME);
    act(() => void vi.advanceTimersByTime(1000));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("never reloads for a real error", async () => {
    await openPage(new TypeError("Cannot read properties of undefined (reading 'name')"));
    expect(screen.getByText(ERROR_TEXT)).toBeTruthy();
    act(() => void vi.advanceTimersByTime(60_000));
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload without a connection", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await openPage(CHROME);
    expect(screen.getByText(ERROR_TEXT)).toBeTruthy();
    act(() => void vi.advanceTimersByTime(60_000));
    expect(reload).not.toHaveBeenCalled();
  });

  it("leaves a page that works alone", async () => {
    await openPage(null);
    expect(screen.getByText("The page")).toBeTruthy();
    act(() => void vi.advanceTimersByTime(60_000));
    expect(reload).not.toHaveBeenCalled();
  });

  it("the start-up script in index.html uses the same key and waits", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const html = readFileSync(resolve(__dirname, "../../../../apps/website/index.html"), "utf8");
    const code = readFileSync(resolve(__dirname, "../components/ErrorBoundary.tsx"), "utf8");
    for (const shared of ['"ppl-stale-chunk-tries"', "[1, 3, 6, 10, 15, 20]"]) {
      expect(html).toContain(shared);
      expect(code).toContain(shared);
    }
  });
});
