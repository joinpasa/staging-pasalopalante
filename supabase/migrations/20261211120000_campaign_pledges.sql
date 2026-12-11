-- Pledges made through a partner's own page (11 Dec 2026; the first is /fashion, "Kindness is fashionable", with LA
-- Fashion Closet).
--
-- A pledge made there is an ordinary row in public.commitments, so it counts in the site's total like any other. This
-- table only remembers which partner page it came through, so the page can show that page's own total and the partner
-- can follow their pledges on a private page.
--
-- Nobody reads or writes these tables through the public API: row level security is on with no policies. The
-- submit-commitment edge function writes a row with the service role, the campaign-tracker edge function reads them
-- for someone holding the partner's private key, and the two functions at the end give the public page its totals and
-- the company names the team has chosen to show.

create table if not exists public.campaign_pledges (
  commitment_id uuid primary key references public.commitments(id) on delete cascade,
  -- the partner page, e.g. 'fashion'
  campaign text not null check (campaign ~ '^[a-z0-9-]{2,40}$'),
  -- what the person or company does there, e.g. 'designer' (a fixed list in submit-commitment)
  role text check (role is null or char_length(role) <= 40),
  -- ticked "the partner may email me about this": only then does the partner see the address
  contact_ok boolean not null default false,
  -- the company's name is shown on the public page. Off until someone with the private key turns it on, so nobody can
  -- put a famous name on the page by typing it into the form.
  shown boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists campaign_pledges_campaign_idx on public.campaign_pledges (campaign, created_at desc);

alter table public.campaign_pledges enable row level security;
revoke all on table public.campaign_pledges from anon, authenticated;
grant select, insert, update, delete on table public.campaign_pledges to service_role;

comment on table public.campaign_pledges is
  'Which partner page a pledge came through (e.g. fashion). Written by submit-commitment, read by campaign-tracker.';

-- The private keys for a partner's tracking page. Only a SHA-256 of each key is kept, never the key itself.
create table if not exists public.campaign_keys (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  campaign text not null check (campaign ~ '^[a-z0-9-]{2,40}$'),
  -- who holds it, e.g. 'LA Fashion Closet'
  label text not null check (char_length(label) between 1 and 80),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

alter table public.campaign_keys enable row level security;
revoke all on table public.campaign_keys from anon, authenticated;
grant select, insert, update, delete on table public.campaign_keys to service_role;

comment on table public.campaign_keys is
  'SHA-256 of the private keys that open a partner''s tracking page. Set revoked_at to close one.';

-- The partner page's own totals: acts pledged, companies, people and countries. Numbers only.
create or replace function public.campaign_totals(_campaign text)
returns table (acts bigint, organisations bigint, people bigint, countries bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(c.pledge_count), 0)::bigint,
         count(*) filter (where c.type = 'organization'),
         count(*) filter (where c.type = 'individual'),
         count(distinct nullif(btrim(c.country), ''))
    from public.campaign_pledges p
    join public.commitments c on c.id = p.commitment_id
   where p.campaign = _campaign
     and c.status = 'published'
$$;

-- The companies whose names the partner has chosen to show, newest first. Name and country only.
create or replace function public.campaign_front_row(_campaign text, _limit integer default 60)
returns table (name text, country text)
language sql stable security definer set search_path = public as $$
  select left(btrim(c.org_name), 80), nullif(btrim(c.country), '')
    from public.campaign_pledges p
    join public.commitments c on c.id = p.commitment_id
   where p.campaign = _campaign
     and p.shown
     and c.status = 'published'
     and c.type = 'organization'
     and coalesce(btrim(c.org_name), '') <> ''
   order by p.created_at desc
   limit least(greatest(coalesce(_limit, 60), 1), 200)
$$;

revoke all on function public.campaign_totals(text) from public;
revoke all on function public.campaign_front_row(text, integer) from public;
grant execute on function public.campaign_totals(text) to anon, authenticated;
grant execute on function public.campaign_front_row(text, integer) to anon, authenticated;
