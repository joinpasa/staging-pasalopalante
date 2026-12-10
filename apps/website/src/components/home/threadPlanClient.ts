import { planPiece, type Sweep } from "./threadPlan";

/*
 * Plans a homepage ribbon piece in a background worker (threadPlan.worker.ts), so the page stays responsive while the
 * ribbons are worked out (11 Dec 2026, Simone: "the homepage loads quite a bit and lag on first open"; "make it less
 * laggy but nothing changes"). The answer is the same planPiece's, only computed elsewhere. One worker serves every
 * piece. Where workers aren't available, or the worker fails, it plans on the page as before.
 */
type Args = Parameters<typeof planPiece>;

// undefined: not made yet; null: not available here, plan on the page
let worker: Worker | null | undefined;
let seq = 0;
const pending = new Map<number, { args: Args; resolve: (s: Sweep[]) => void }>();

const onPage = (args: Args) => planPiece(...args);

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  worker = null;
  if (typeof Worker === "undefined") return null;
  try {
    const w = new Worker(new URL("./threadPlan.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<{ id: number; sweeps?: Sweep[]; error?: string }>) => {
      const job = pending.get(e.data.id);
      if (!job) return;
      pending.delete(e.data.id);
      job.resolve(e.data.sweeps ?? onPage(job.args));
    };
    // the worker couldn't load or broke: plan everything still waiting on the page, and every piece from now on
    w.onerror = (ev) => {
      ev.preventDefault?.();
      worker = null;
      w.terminate();
      const jobs = [...pending.values()];
      pending.clear();
      jobs.forEach((j) => j.resolve(onPage(j.args)));
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

export function planInWorker(...args: Args): Promise<Sweep[]> {
  const w = getWorker();
  if (!w) return Promise.resolve(onPage(args));
  return new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, { args, resolve });
    try {
      w.postMessage({ id, args });
    } catch {
      pending.delete(id);
      resolve(onPage(args));
    }
  });
}
