// Shows the access-code screen when the backend says one is needed. No accounts, just a shared code.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, clearCode, errorText, setCode } from "../lib/api";

export default function AccessGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "locked" | "open" | "error">("loading");
  const [code, setInput] = useState("");
  const [error, setError] = useState("");

  /** Asks the server if we're allowed in. Returns true when the app can open. */
  const check = useCallback(async (): Promise<boolean> => {
    try {
      const s = await api<{ required: boolean; valid: boolean }>("/session");
      const open = !s.required || s.valid;
      setState(open ? "open" : "locked");
      return open;
    } catch (e) {
      setError(errorText(e));
      setState("error");
      return false;
    }
  }, []);

  useEffect(() => {
    check();
    const relock = () => { clearCode(); setState("locked"); };
    window.addEventListener("bi-auth-needed", relock);
    return () => window.removeEventListener("bi-auth-needed", relock);
  }, [check]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setCode(code.trim());
    setError("");
    if (!(await check()) && state !== "error") {
      clearCode();
      setError("That code isn't right.");
    }
  }

  if (state === "open") return <>{children}</>;
  if (state === "loading") return <div className="p-10 text-center text-slate-500">Loading…</div>;
  if (state === "error") {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <p className="mb-3 font-semibold text-red-700">Can't reach the app's server.</p>
        <p className="mb-4 text-sm text-slate-600">{error}</p>
        <button className="btn" onClick={() => { setState("loading"); check(); }}>Try again</button>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">BI Leads</h1>
          <p className="text-sm text-slate-500">Enter the access code to continue.</p>
        </div>
        <input className="input" type="password" autoFocus placeholder="Access code" value={code} onChange={(e) => setInput(e.target.value)} />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button className="btn btn-primary w-full" disabled={!code.trim()}>Continue</button>
      </form>
    </div>
  );
}
