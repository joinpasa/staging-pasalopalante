// Public page opened from the link at the bottom of every email. One click to confirm.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [state, setState] = useState<"loading" | "ready" | "done" | "already" | "bad" | "error">("loading");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!token) return setState("bad");
    fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (r.status === 404) return setState("bad");
        const d = await r.json();
        setEmail(d.email);
        setState(d.already ? "already" : "ready");
      })
      .catch(() => setState("error"));
  }, [token]);

  async function confirm() {
    const r = await fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`, { method: "POST" });
    setState(r.ok ? "done" : "error");
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md space-y-4 text-center">
        <div className="text-lg font-bold">Branding Innovations</div>
        {state === "loading" && <p className="text-slate-500">One moment…</p>}
        {state === "ready" && (
          <>
            <p>Unsubscribe <b>{email}</b> from our emails?</p>
            <button className="btn btn-primary w-full" onClick={confirm}>Yes, unsubscribe me</button>
          </>
        )}
        {state === "done" && <p className="text-green-700">You've been unsubscribed. You won't get any more emails from us.</p>}
        {state === "already" && <p className="text-slate-700">You're already unsubscribed. Nothing more to do.</p>}
        {state === "bad" && <p className="text-red-700">This unsubscribe link isn't valid. Please reply to any of our emails and we'll remove you.</p>}
        {state === "error" && <p className="text-red-700">Something went wrong. Please try again in a minute.</p>}
      </div>
    </div>
  );
}
