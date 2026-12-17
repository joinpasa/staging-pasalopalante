-- BI Leads: database setup. Run this once in the Supabase SQL Editor.
-- Safe to re-run: everything uses "if not exists" / "or replace".

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Where a lead came from. Every lead has exactly one.
create table if not exists sources (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists sources_name_key on sources (lower(name));

-- Coloured labels. A lead can have many.
create table if not exists tags (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  colour     text not null default '#2563eb',
  created_at timestamptz not null default now()
);
create unique index if not exists tags_name_key on tags (lower(name));

create table if not exists leads (
  id                uuid primary key default gen_random_uuid(),
  name              text not null default '',
  email             text not null unique,            -- always stored lower-case
  whatsapp          text not null default '',
  source_id         uuid not null references sources(id) on delete restrict,
  stage             text not null default 'New' check (stage in ('New', 'Won', 'Dropped')),
  subscribed        boolean not null default true,   -- false once they unsubscribe
  marketing_consent boolean not null default false,  -- agreed to marketing emails
  -- Random secret used in the unsubscribe link (two UUIDs = 244 random bits).
  unsubscribe_token text not null unique
                    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  next_follow_up    date,
  details           jsonb not null default '{}'::jsonb,  -- any extra form fields
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists leads_stage_idx     on leads (stage);
create index if not exists leads_source_idx    on leads (source_id);
create index if not exists leads_followup_idx  on leads (next_follow_up) where next_follow_up is not null;
create index if not exists leads_created_idx   on leads (created_at desc);

create table if not exists lead_tags (
  lead_id uuid not null references leads(id) on delete cascade,
  tag_id  uuid not null references tags(id)  on delete cascade,
  primary key (lead_id, tag_id)
);
create index if not exists lead_tags_tag_idx on lead_tags (tag_id);

create table if not exists notes (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references leads(id) on delete cascade,
  text       text not null,
  created_at timestamptz not null default now()
);
create index if not exists notes_lead_idx on notes (lead_id, created_at desc);

create table if not exists broadcasts (
  id              uuid primary key default gen_random_uuid(),
  subject         text not null default '',
  body_html       text not null default '',
  audience_filter jsonb not null default '{}'::jsonb,   -- {"tag_id","source_id","stage"}
  status          text not null default 'draft'
                  check (status in ('draft', 'sending', 'sent', 'cancelled')),
  created_at      timestamptz not null default now(),
  sent_at         timestamptz                            -- set when the last email goes out
);

create table if not exists broadcast_recipients (
  broadcast_id uuid not null references broadcasts(id) on delete cascade,
  lead_id      uuid not null references leads(id)      on delete cascade,
  status       text not null default 'pending'
               check (status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  error        text,
  sent_at      timestamptz,
  claimed_at   timestamptz,
  primary key (broadcast_id, lead_id)
);
create index if not exists br_status_idx on broadcast_recipients (broadcast_id, status);
create index if not exists br_sent_idx   on broadcast_recipients (sent_at) where status = 'sent';

create table if not exists settings (
  key   text primary key,
  value text not null default ''
);

-- Tiny table used by the public capture endpoint to rate-limit by IP.
create table if not exists rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         int not null default 0
);

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Keep leads.updated_at fresh.
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists leads_touch on leads;
create trigger leads_touch before update on leads
  for each row execute function touch_updated_at();

-- Grab up to p_limit pending recipients for sending. "skip locked" means two
-- senders running at once (browser + scheduler) can never pick the same person,
-- so nobody gets the same newsletter twice. Rows stuck "sending" for >5 min are retried.
create or replace function claim_recipients(p_broadcast uuid, p_limit int)
returns setof uuid language sql as $$
  with picked as (
    select br.lead_id
    from broadcast_recipients br
    where br.broadcast_id = p_broadcast
      and (br.status = 'pending'
           or (br.status = 'sending' and br.claimed_at < now() - interval '5 minutes'))
    order by br.lead_id
    limit p_limit
    for update skip locked
  )
  update broadcast_recipients br
     set status = 'sending', claimed_at = now()
    from picked
   where br.broadcast_id = p_broadcast and br.lead_id = picked.lead_id
  returning br.lead_id;
$$;

-- Returns true if the caller is still under the limit (p_max hits per p_window seconds).
create or replace function hit_rate_limit(p_key text, p_max int, p_window int)
returns boolean language plpgsql as $$
declare h int;
begin
  insert into rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window) then now() else r.window_start end
  returning r.hits into h;
  return h <= p_max;
end $$;

-- Sent / pending / failed counts per broadcast, for the history list.
create or replace view broadcast_stats with (security_invoker = true) as
  select broadcast_id,
         count(*)                                              as total,
         count(*) filter (where status = 'sent')               as sent,
         count(*) filter (where status in ('pending','sending')) as pending,
         count(*) filter (where status = 'failed')             as failed,
         count(*) filter (where status = 'skipped')            as skipped
  from broadcast_recipients
  group by broadcast_id;

-- ---------------------------------------------------------------------------
-- Security: Row Level Security ON for every table, and NO policies.
-- That means the public/anon key can read and write nothing. Only the Netlify
-- Functions (using the service role key) can touch the data.
-- ---------------------------------------------------------------------------
alter table sources              enable row level security;
alter table tags                 enable row level security;
alter table leads                enable row level security;
alter table lead_tags            enable row level security;
alter table notes                enable row level security;
alter table broadcasts           enable row level security;
alter table broadcast_recipients enable row level security;
alter table settings             enable row level security;
alter table rate_limits          enable row level security;

-- Belt and braces: also remove the default grants for the public roles.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

-- Newer Supabase projects don't give the backend role access automatically, so grant it
-- explicitly. service_role is what the Netlify Functions use. Nobody else gets anything.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Starting data (needed by the app)
-- ---------------------------------------------------------------------------
insert into sources (name) values
  ('UK website contact form'),
  ('UAE website contact form'),
  ('Drink Development Guide download'),
  ('Popup'),
  ('Manual entry'),
  ('CSV import'),
  ('Referral'),
  ('Other')                      -- fallback when a form sends a source we don't recognise
on conflict (lower(name)) do nothing;

insert into settings (key, value) values
  ('sender_name',       'Branding Innovations'),
  ('sender_email',      'info@brandinginnovations.co.uk'),
  ('footer_text',       'Branding Innovations — drinks development consultancy, UK & UAE.'),
  ('daily_cap',         '400'),
  ('access_code_enabled', 'true'),
  ('default_tags',      '[]')   -- list of tag ids added to every new lead
on conflict (key) do nothing;
