import { planPiece } from "./threadPlan";

/*
 * The homepage ribbon's planner, off the main thread (11 Dec 2026): ThreadPiece measures its section on the page and
 * sends the boxes here; the same planPiece works out the sweeps and sends them back. See threadPlanClient.ts.
 */
type Req = { id: number; args: Parameters<typeof planPiece> };
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Req>) => void) | null; postMessage(m: unknown): void };

ctx.onmessage = (e) => {
  const { id, args } = e.data;
  try {
    ctx.postMessage({ id, sweeps: planPiece(...args) });
  } catch (err) {
    ctx.postMessage({ id, error: String(err) });
  }
};
