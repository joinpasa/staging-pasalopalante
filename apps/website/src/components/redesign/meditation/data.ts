import { useQuery } from "@tanstack/react-query";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { REGISTER_FUNCTION } from "./config";

/*
 * Live reads and the one write for /meditation-day. Both need database pieces that are written as files only until
 * go-live (supabase/migrations/20261209122000_meditation_registrations.sql and supabase/functions/meditation-register).
 * The page copes when they are missing: the count simply doesn't show, and the form says the list isn't open yet.
 */

/** How many people have pre-registered with us (meditation_registration_count()), or null when it isn't live. */
export function useRegistrationCount() {
  return useQuery({
    queryKey: ["meditation", "registration-count"],
    retry: false,
    staleTime: 60_000,
    queryFn: async (): Promise<number | null> => {
      // Not in the generated types until the migration is applied; bound so supabase-js keeps its `this`.
      const rpc = supabasePublic.rpc.bind(supabasePublic) as unknown as (fn: string) => Promise<{ data: unknown; error: unknown }>;
      try {
        const { data, error } = await rpc("meditation_registration_count");
        if (error) return null;
        const n = Number(data);
        return Number.isFinite(n) ? n : null;
      } catch {
        return null;
      }
    },
  });
}

export interface RegistrationInput {
  first_name: string;
  email: string;
  country: string;
  whatsapp: string | null;
  reminders: boolean;
  pledge_interest: boolean;
  lang: string;
  source: { source?: string; medium?: string; campaign?: string; content?: string; referrer?: string } | null;
}

export type RegisterOutcome = "ok" | "not_live" | "rate_limited" | "invalid" | "error";

/** Sends one pre-registration to the meditation-register function. Never throws. */
export async function sendRegistration(input: RegistrationInput): Promise<RegisterOutcome> {
  try {
    const { error } = await supabasePublic.functions.invoke(REGISTER_FUNCTION, { body: input });
    if (!error) return "ok";
    const ctx = (error as { context?: unknown }).context;
    if (typeof Response !== "undefined" && ctx instanceof Response) {
      if (ctx.status === 429) return "rate_limited";
      if (ctx.status === 400) return "invalid";
      // 404: the function hasn't been deployed yet
      if (ctx.status === 404) return "not_live";
      return "error";
    }
    // no response at all (FunctionsFetchError / FunctionsRelayError): treat as not live yet
    return "not_live";
  } catch {
    return "not_live";
  }
}

/** True on the local dev server and other non-production hosts: the form never sends from there. */
export function isLocalPreview(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".localhost");
}
