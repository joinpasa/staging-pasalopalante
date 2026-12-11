import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

/**
 * Runs the partner-page pledges migration (supabase/migrations/20261211120000_campaign_pledges.sql) on an in-memory
 * Postgres, with a small stand-in for public.commitments, and checks the totals, the names shown and who can read what.
 */
const MIGRATION = fs.readFileSync(path.resolve(__dirname, "../../supabase/migrations/20261211120000_campaign_pledges.sql"), "utf8");

const SCHEMA = `
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE TABLE public.commitments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
    type text, first_name text, email text, org_name text, pledge_count integer, status text NOT NULL DEFAULT 'published', country text);
  ALTER TABLE public.commitments ENABLE ROW LEVEL SECURITY;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  GRANT ALL ON public.commitments TO service_role;
`;

let db: PGlite;

async function pledge(type: "individual" | "organization", acts: number, over: { org?: string; country?: string; status?: string; campaign?: string | null; shown?: boolean } = {}) {
  const r = await db.query<{ id: string }>(
    "INSERT INTO public.commitments (type, first_name, email, org_name, pledge_count, status, country) VALUES ($1, 'Test', 'test@example.com', $2, $3, $4, $5) RETURNING id",
    [type, over.org ?? null, acts, over.status ?? "published", over.country ?? "Puerto Rico"],
  );
  const id = r.rows[0].id;
  if (over.campaign !== null) {
    await db.query("INSERT INTO public.campaign_pledges (commitment_id, campaign, shown) VALUES ($1, $2, $3)", [id, over.campaign ?? "fashion", over.shown ?? false]);
  }
  return id;
}

const as = async <T>(role: string, run: () => Promise<T>) => {
  await db.exec(`SET ROLE ${role}`);
  try {
    return await run();
  } finally {
    await db.exec("RESET ROLE");
  }
};

const totals = async (campaign = "fashion") =>
  (await db.query<Record<string, number>>("SELECT * FROM public.campaign_totals($1)", [campaign])).rows[0];

beforeEach(async () => {
  db = new PGlite();
  await db.exec(SCHEMA);
  await db.exec(MIGRATION);
});

describe("partner page pledges", () => {
  it("can be run a second time", async () => {
    await expect(db.exec(MIGRATION)).resolves.toBeDefined();
  });

  it("adds up only that page's counted pledges", async () => {
    await pledge("organization", 1000, { org: "Maison A" });
    await pledge("individual", 11, { country: "India" });
    await pledge("organization", 5_000_000, { org: "Too Big", status: "pending" });
    await pledge("individual", 500, { campaign: null });
    await pledge("individual", 7, { campaign: "another-page" });
    expect(await totals()).toMatchObject({ acts: 1011, organisations: 1, people: 1, countries: 2 });
    expect(await totals("nothing-here")).toMatchObject({ acts: 0, organisations: 0, people: 0, countries: 0 });
  });

  it("shows a company's name only once it has been switched on", async () => {
    const id = await pledge("organization", 100, { org: "Maison A" });
    await pledge("organization", 100, { org: "Hidden House" });
    await pledge("individual", 5, { shown: true });
    const row = async () => (await db.query<{ name: string }>("SELECT * FROM public.campaign_front_row('fashion')")).rows.map((r) => r.name);
    expect(await row()).toEqual([]);
    await as("service_role", () => db.query("UPDATE public.campaign_pledges SET shown = true WHERE commitment_id = $1", [id]));
    expect(await row()).toEqual(["Maison A"]);
  });

  it("lets a visitor read the totals and shown names, and nothing else", async () => {
    await pledge("organization", 100, { org: "Maison A", shown: true });
    for (const role of ["anon", "authenticated"]) {
      await as(role, async () => {
        expect(await totals()).toMatchObject({ acts: 100 });
        expect((await db.query("SELECT * FROM public.campaign_front_row('fashion')")).rows).toEqual([{ name: "Maison A", country: "Puerto Rico" }]);
        await expect(db.query("SELECT * FROM public.campaign_pledges")).rejects.toThrow(/permission denied/);
        await expect(db.query("SELECT * FROM public.campaign_keys")).rejects.toThrow(/permission denied/);
        await expect(db.query("UPDATE public.campaign_pledges SET shown = true")).rejects.toThrow(/permission denied/);
      });
    }
  });

  it("lets the edge functions write pledges and keys", async () => {
    const id = await pledge("individual", 3, { campaign: null });
    await as("service_role", async () => {
      await db.query("INSERT INTO public.campaign_pledges (commitment_id, campaign, role, contact_ok) VALUES ($1, 'fashion', 'model', true)", [id]);
      await db.query("INSERT INTO public.campaign_keys (key_hash, campaign, label) VALUES ($1, 'fashion', 'Test')", ["a".repeat(64)]);
      await db.query("UPDATE public.campaign_keys SET last_used_at = now()");
    });
    await expect(db.query("INSERT INTO public.campaign_keys (key_hash, campaign, label) VALUES ('not-a-hash', 'fashion', 'Test')")).rejects.toThrow();
  });

  it("forgets the pledge's page when the pledge itself is deleted", async () => {
    const id = await pledge("individual", 3);
    await db.query("DELETE FROM public.commitments WHERE id = $1", [id]);
    expect((await db.query("SELECT * FROM public.campaign_pledges")).rows).toEqual([]);
  });
});
