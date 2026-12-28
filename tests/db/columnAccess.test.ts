import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Column access for pledges and acts: runs the column access migration on
 * stand-ins that start with table-wide grants, then reads as a visitor, a
 * member and the service role. Also scans later migrations, so a new one
 * can't grant either table as a whole again.
 */
const DIR = path.resolve(__dirname, "../../supabase/migrations");
const FILE = "20261228100000_column_access.sql";
const MIGRATION = fs.readFileSync(path.join(DIR, FILE), "utf8");

const ME = "00000000-0000-0000-0000-000000000001";
const OTHER = "00000000-0000-0000-0000-000000000002";

const SCHEMA = `
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
    $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

  CREATE TABLE public.commitments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz DEFAULT now(), type text,
    first_name text, email text, org_name text, org_website text, pledge_count integer, message text,
    language text, status text, moderation_reason text, user_id uuid, help_role text, country text,
    org_type text, last_name text, phone text, partner_sheet_id text, utm_source text, utm_medium text,
    utm_campaign text, utm_content text, referrer_host text
  );
  CREATE TABLE public.acts_of_kindness (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz DEFAULT now(), mode text,
    description text, first_name text, video_url text, photo_paths text[], type_tag text, category text,
    language text, status text, moderation_reason text, user_id uuid, email text, ip_address text,
    user_agent text, terms_version text, privacy_version text, community_guidelines_version text,
    tags text[], tag_confidence numeric, classified_at timestamptz, to_user_id uuid, act_type text,
    share_on_wall boolean DEFAULT true, link_preview_image text
  );
  ALTER TABLE public.commitments ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.acts_of_kindness ENABLE ROW LEVEL SECURITY;
  GRANT ALL ON public.commitments, public.acts_of_kindness TO anon, authenticated, service_role;
  CREATE POLICY "Public can aggregate published commitments" ON public.commitments
    FOR SELECT TO anon, authenticated USING (status = 'published');
  CREATE POLICY "Users can view their own commitments" ON public.commitments FOR SELECT USING (auth.uid() = user_id);
  CREATE POLICY "Users can update their own commitments" ON public.commitments FOR UPDATE USING (auth.uid() = user_id);
  CREATE POLICY "Users can delete their own commitments" ON public.commitments FOR DELETE USING (auth.uid() = user_id);
  CREATE POLICY "Public can view published acts" ON public.acts_of_kindness
    FOR SELECT USING (status = 'published' AND share_on_wall = true);
  CREATE POLICY "Users can view their own acts" ON public.acts_of_kindness FOR SELECT USING (auth.uid() = user_id);
  CREATE POLICY "Users can update their own acts" ON public.acts_of_kindness FOR UPDATE USING (auth.uid() = user_id);
  CREATE POLICY "Users can delete their own acts" ON public.acts_of_kindness FOR DELETE USING (auth.uid() = user_id);
  CREATE VIEW public.pledge_totals WITH (security_invoker = true) AS
    SELECT COALESCE(sum(pledge_count), 0::bigint) AS total_pledged_acts, count(*) AS total_commitments
    FROM public.commitments WHERE status = 'published';
  GRANT SELECT ON public.pledge_totals TO anon, authenticated;
  CREATE TABLE public.thanks (id serial PRIMARY KEY, act_id uuid, from_user_id uuid);
  ALTER TABLE public.thanks ENABLE ROW LEVEL SECURITY;
  GRANT ALL ON public.thanks TO authenticated;
  GRANT USAGE ON SEQUENCE public.thanks_id_seq TO authenticated;
  CREATE POLICY "Participants view thanks on their acts" ON public.thanks FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.acts_of_kindness a
      WHERE a.id = thanks.act_id AND (a.user_id = auth.uid() OR a.to_user_id = auth.uid())));

  CREATE FUNCTION public.enqueue_email(text, jsonb) RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT 1::bigint $$;
  CREATE FUNCTION public.read_email_batch(text, integer, integer) RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT 1::bigint $$;
  CREATE FUNCTION public.delete_email(text, bigint) RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT 1::bigint $$;
  CREATE FUNCTION public.move_to_dlq(text, text, bigint, jsonb) RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT 1::bigint $$;
  CREATE FUNCTION public.check_and_log_rate_limit(text, text, integer, integer) RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT 1::bigint $$;
  CREATE FUNCTION public.check_and_log_photo_upload(text, integer, integer) RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT 1::bigint $$;
  GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

  INSERT INTO public.commitments (type, first_name, last_name, email, phone, pledge_count, status, country, user_id) VALUES
    ('individual', 'A', 'B', 'a@example.org', '1', 10, 'published', 'Brazil', '${ME}'),
    ('organization', 'C', 'D', 'c@example.org', '2', 90, 'published', 'India', '${OTHER}'),
    ('individual', 'E', 'F', 'e@example.org', '3', 5, 'pending', 'India', '${OTHER}');
  INSERT INTO public.acts_of_kindness (mode, description, first_name, email, ip_address, status, share_on_wall, user_id, to_user_id) VALUES
    ('gave', 'one', 'A', 'a@example.org', '10.0.0.1', 'published', true, '${ME}', '${OTHER}'),
    ('gave', 'two', 'C', 'c@example.org', '10.0.0.2', 'published', false, '${ME}', null),
    ('gave', 'three', 'E', 'e@example.org', '10.0.0.3', 'published', true, '${OTHER}', null);
  INSERT INTO public.thanks (act_id, from_user_id) SELECT id, '${OTHER}' FROM public.acts_of_kindness WHERE description = 'one';
`;

let db: PGlite;

async function as<T>(role: "anon" | "authenticated" | "service_role", uid: string, sql: string): Promise<T[]> {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [uid]);
  await db.exec(`SET ROLE ${role}`);
  try {
    return (await db.query<T>(sql)).rows;
  } finally {
    await db.exec("RESET ROLE");
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SCHEMA);
  await db.exec(MIGRATION);
  await db.exec(MIGRATION); // safe to run twice
});

const PRIVATE: [string, string[]][] = [
  ["commitments", ["email", "phone", "first_name", "last_name", "message", "moderation_reason", "utm_source", "referrer_host"]],
  ["acts_of_kindness", ["email", "ip_address", "user_agent", "moderation_reason"]],
];

describe("column access", () => {
  for (const [table, columns] of PRIVATE)
    for (const role of ["anon", "authenticated"] as const)
      it(`${role} can't read private columns of ${table}`, async () => {
        for (const c of columns)
          await expect(as(role, ME, `SELECT ${c} FROM public.${table}`)).rejects.toThrow(/permission denied/);
        await expect(as(role, ME, `SELECT * FROM public.${table}`)).rejects.toThrow(/permission denied/);
      });

  it("pages still read what they show", async () => {
    const wall =
      "SELECT id, description, first_name, photo_paths, video_url, link_preview_image, created_at, mode, act_type, language, user_id FROM public.acts_of_kindness WHERE status = 'published'";
    expect(await as("anon", "", wall)).toHaveLength(2);
    expect(await as("authenticated", ME, wall)).toHaveLength(3);
    expect(await as("anon", "", "SELECT * FROM public.pledge_totals")).toEqual([
      { total_pledged_acts: 100, total_commitments: 2 },
    ]);
    expect(await as("authenticated", ME, "SELECT * FROM public.pledge_totals")).toHaveLength(1);
    expect(await as("anon", "", "SELECT country, pledge_count FROM public.commitments WHERE status = 'published'")).toHaveLength(2);
    expect(
      await as("authenticated", ME, `SELECT id, pledge_count, type, created_at FROM public.commitments WHERE user_id = '${ME}'`),
    ).toHaveLength(1);
    expect(await as("authenticated", OTHER, "SELECT id FROM public.thanks")).toHaveLength(1);
  });

  it("members change only the amount of their own pledge, and delete their own rows", async () => {
    await as("authenticated", ME, `UPDATE public.commitments SET pledge_count = 20 WHERE user_id = '${ME}'`);
    expect(await as("anon", "", "SELECT total_pledged_acts FROM public.pledge_totals")).toEqual([{ total_pledged_acts: 110 }]);
    await expect(as("authenticated", ME, "UPDATE public.commitments SET status = 'published'")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ME, "UPDATE public.acts_of_kindness SET share_on_wall = true")).rejects.toThrow(/permission denied/);
    await expect(as("anon", "", "DELETE FROM public.commitments")).rejects.toThrow(/permission denied/);
    await as("authenticated", ME, "DELETE FROM public.acts_of_kindness WHERE description = 'two'");
    await as("authenticated", ME, "DELETE FROM public.acts_of_kindness WHERE description = 'three'");
    expect(await as("service_role", "", "SELECT id FROM public.acts_of_kindness")).toHaveLength(2);
  });

  it("internal functions run for the service role only", async () => {
    for (const call of [
      "enqueue_email('q', '{}')", "read_email_batch('q', 1, 1)", "delete_email('q', 1)",
      "move_to_dlq('q', 'd', 1, '{}')", "check_and_log_rate_limit('a', 'b', 1, 1)", "check_and_log_photo_upload('a', 1, 1)",
    ]) {
      await expect(as("anon", "", `SELECT public.${call}`)).rejects.toThrow(/permission denied/);
      await expect(as("authenticated", ME, `SELECT public.${call}`)).rejects.toThrow(/permission denied/);
      expect(await as("service_role", "", `SELECT public.${call}`)).toHaveLength(1);
    }
  });

  it("no later migration grants either table as a whole", () => {
    const wide =
      /GRANT\s+(?:ALL(?:\s+PRIVILEGES)?|[A-Z, ]*SELECT[A-Z, ]*)\s+ON\s+(?:TABLE\s+)?[^;]*\b(?:commitments|acts_of_kindness|ALL\s+TABLES)\b[^;]*\bTO\b[^;]*\b(?:anon|authenticated|public)\b/i;
    const later = fs.readdirSync(DIR).filter((f) => f.endsWith(".sql") && f > FILE);
    const offenders = later.filter((f) => wide.test(fs.readFileSync(path.join(DIR, f), "utf8").replace(/--.*$/gm, "")));
    expect(offenders).toEqual([]);
    expect(wide.test("GRANT SELECT ON public.commitments TO anon")).toBe(true);
    expect(wide.test("GRANT SELECT (id) ON public.commitments TO anon")).toBe(false);
  });
});
