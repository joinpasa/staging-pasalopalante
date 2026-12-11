import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { ROLES, type Role } from "../config";

/*
 * The partner's private page (supabase/functions/campaign-tracker). Their link is /fashion/tracker#k=<key>: a script at
 * the top of index.html moves the key from the address into this browser's storage before anything else on the page can
 * read the address, and from there it is only ever sent to that one function.
 */

export type TrackedPledge = {
  id: string;
  at: string;
  kind: "company" | "person";
  company: string | null;
  website: string | null;
  name: string;
  email: string | null;
  country: string | null;
  role: string | null;
  acts: number;
  /** "checking": a very large pledge the team is confirming; "removed": no longer counted */
  state: "counted" | "checking" | "removed";
  via: string | null;
  shown: boolean;
};
export type Tracked = { label: string; world: number; pledges: TrackedPledge[] };

const STORE = "fashion-tracker-key";

export function readKey(): string | null {
  try {
    return localStorage.getItem(STORE) || keyIn(window.location.hash);
  } catch {
    return keyIn(window.location.hash);
  }
}

export function keepKey(key: string | null) {
  try {
    if (key) localStorage.setItem(STORE, key);
    else localStorage.removeItem(STORE);
  } catch {
    /* storage blocked: the link opens the page each time instead */
  }
}

/** The key in a pasted private link, or the key itself. */
export function keyIn(text: string): string | null {
  const t = text.trim();
  const k = /[#&?]k=([\w-]+)/.exec(t)?.[1] ?? (/^[\w-]{20,200}$/.test(t) ? t : null);
  return k && k.length >= 20 ? k : null;
}

export class TrackerError extends Error {
  constructor(public readonly badKey: boolean) {
    super(badKey ? "bad key" : "unavailable");
  }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabasePublic.functions.invoke("campaign-tracker", { body });
  if (error) throw new TrackerError((error as { context?: { status?: number } }).context?.status === 401);
  return data as T;
}

const tracked = (key: string | null) => ["fashion-tracker", key ?? "none"];

export function useTracked(key: string | null) {
  return useQuery({
    queryKey: tracked(key),
    enabled: !!key,
    queryFn: async () => {
      const d = await call<Tracked>({ key, action: "read" });
      return { ...d, pledges: (d.pledges ?? []).filter((p) => p.state !== "removed") };
    },
    retry: (n, e) => !(e instanceof TrackerError && e.badKey) && n < 2,
    staleTime: 60_000,
    refetchInterval: (q) => (q.state.status === "error" ? false : 120_000),
  });
}

/** Put a company on the page's front row, or take it off. The switch moves at once and goes back if saving fails. */
export function useShow(key: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, shown }: { id: string; shown: boolean }) => call({ key, action: shown ? "show" : "hide", id }),
    onMutate: ({ id, shown }) => {
      const before = queryClient.getQueryData<Tracked>(tracked(key));
      if (before) queryClient.setQueryData<Tracked>(tracked(key), { ...before, pledges: before.pledges.map((p) => (p.id === id ? { ...p, shown } : p)) });
      return { before };
    },
    onError: (_e, _v, ctx) => ctx?.before && queryClient.setQueryData(tracked(key), ctx.before),
  });
}

/* ------------------------------------------------------------------ words for what we hold */

const ROLE_NAMES: Record<Role, string> = {
  designer: "Designers and fashion houses",
  retail: "Shops and brands",
  model: "Models",
  agency: "Agencies",
  beauty: "Hair, make-up and styling",
  "photo-press": "Photography, film and press",
  show: "Show production",
  student: "Students and schools",
  other: "Something else",
};
export const roleName = (r: string | null) => ((ROLES as readonly string[]).includes(r ?? "") ? ROLE_NAMES[r as Role] : "Not said");

const VIA: Record<string, string> = {
  "lafc-instagram": "Your Instagram",
  "lafc-website": "Your website",
  "lafc-email": "Your emails",
  "lafc-whatsapp": "Your WhatsApp",
  "lafc-linkedin": "Your LinkedIn",
  "lafc-qr": "Your QR code",
  whatsapp: "Shared on WhatsApp",
  linkedin: "Shared on LinkedIn",
  facebook: "Shared on Facebook",
  x: "Shared on X",
  link: "A copied link",
};
/** How a pledger reached the page. */
export function viaName(v: string | null): string {
  if (!v) return "Straight to the page";
  if (VIA[v]) return VIA[v];
  if (/instagram/.test(v)) return "Instagram";
  if (/google|bing|duckduckgo/.test(v)) return "A search";
  if (/facebook/.test(v)) return "Facebook";
  if (/linkedin|lnkd/.test(v)) return "LinkedIn";
  if (/lafashioncloset/.test(v)) return "Your website";
  return v.replace(/^www\./, "");
}

export const whoIs = (p: TrackedPledge) => (p.kind === "company" ? p.company || p.name : p.name) || "Someone kind";

/** Only a plain web address becomes a link: these were typed in by strangers. */
export function safeSite(site: string | null): { href: string; text: string } | null {
  if (!site) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return { href: u.href, text: u.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ the file they can download */

const cell = (v: string | number | null) => {
  let s = String(v ?? "");
  // a cell that starts like a formula is kept as plain text when a spreadsheet opens it
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export function saveCsv(pledges: TrackedPledge[]) {
  const head = ["Date", "Type", "Company", "Name", "Email", "Website", "What they do", "Country", "Acts of kindness", "How they found the page", "Status"];
  const rows = pledges.map((p) => [
    new Date(p.at).toLocaleDateString("en-CA"),
    p.kind === "company" ? "Company" : "Person",
    p.company ?? "",
    p.name,
    p.email ?? "",
    p.website ?? "",
    roleName(p.role),
    p.country ?? "",
    p.acts,
    viaName(p.via),
    p.state === "counted" ? "Counted" : "Being confirmed",
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `fashion-pledges-${new Date().toLocaleDateString("en-CA")}.csv`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
