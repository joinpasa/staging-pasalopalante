import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * The private numbers page (/numbers): only the edge function (the service role) can reach its two tables, its bucket
 * is private, and no figures, keys or hashes are in the files that ship with the website.
 */
const ROOT = path.resolve(__dirname, "../..");
const MIGRATION = fs.readFileSync(path.join(ROOT, "supabase/migrations/20261228110000_team_numbers.sql"), "utf8");
const PAGE = path.join(ROOT, "apps/website/public/numbers");
const HASH = "a".repeat(64);

const SCHEMA = `
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
  CREATE SCHEMA storage;
  CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
`;

describe("team numbers", () => {
  let db: PGlite;
  const as = async (role: string, sql: string) => {
    await db.exec(`SET ROLE ${role}`);
    try {
      return await db.query(sql);
    } finally {
      await db.exec("RESET ROLE");
    }
  };

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SCHEMA);
    await db.exec(MIGRATION);
    await db.exec(MIGRATION); // safe to run twice
  }, 60_000);

  it.each(["anon", "authenticated"])("%s can neither read nor write the figures or the keys", async (role) => {
    for (const table of ["team_numbers", "team_numbers_keys"]) {
      await expect(as(role, `SELECT * FROM public.${table}`)).rejects.toThrow(/permission denied/);
      await expect(as(role, `DELETE FROM public.${table}`)).rejects.toThrow(/permission denied/);
    }
    await expect(as(role, `INSERT INTO public.team_numbers (data) VALUES ('{}')`)).rejects.toThrow(/permission denied/);
    await expect(as(role, `INSERT INTO public.team_numbers_keys (key_hash, label) VALUES ('${HASH}', 'x')`)).rejects.toThrow(/permission denied/);
  });

  it("the function can save the figures, in one row, and keys can't save unless told so", async () => {
    await as("service_role", `INSERT INTO public.team_numbers (data) VALUES ('{"a":1}')`);
    await expect(as("service_role", `INSERT INTO public.team_numbers (id, data) VALUES (2, '{}')`)).rejects.toThrow(/check/);
    await as("service_role", `INSERT INTO public.team_numbers_keys (key_hash, label) VALUES ('${HASH}', 'Page link')`);
    const { rows } = await as("service_role", `SELECT can_save FROM public.team_numbers_keys`);
    expect(rows).toEqual([{ can_save: false }]);
    await expect(as("service_role", `INSERT INTO public.team_numbers_keys (key_hash, label) VALUES ('not a hash', 'x')`)).rejects.toThrow(/check/);
  });

  it("keeps the pictures in a private bucket", async () => {
    const { rows } = await db.query(`SELECT public FROM storage.buckets WHERE id = 'team-numbers'`);
    expect(rows).toEqual([{ public: false }]);
  });

  it("ships no figures, pictures of posts, keys or hashes with the page", () => {
    const files = (fs.readdirSync(PAGE, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, "/"));
    expect(files.filter((f) => /\.(json|csv|mp4|webp|jpe?g)$/.test(f) || f.startsWith("posts"))).toEqual([]);
    const text = ["index.html", "app.js", "open.js"].map((f) => fs.readFileSync(path.join(PAGE, f), "utf8")).join("\n");
    expect(text).not.toMatch(/\b[0-9a-f]{64}\b/);
    expect(text).not.toMatch(/\/numbers\/?#[a-z0-9]{6,}/);
    expect(MIGRATION).not.toMatch(/\b[0-9a-f]{64}\b/);
    expect(text).toMatch(/<meta name="robots" content="noindex, nofollow">/);
  });
});
