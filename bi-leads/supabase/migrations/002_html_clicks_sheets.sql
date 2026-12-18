-- BI Leads add-on: HTML emails, images, click tracking, short links, Google Sheet sync.
-- Run AFTER 001_init.sql. Safe to re-run.

-- ---------------------------------------------------------------------------
-- Broadcasts: how the email was written, designer-template fields, UTM campaign name
-- ---------------------------------------------------------------------------
alter table broadcasts add column if not exists mode         text  not null default 'visual';
alter table broadcasts add column if not exists template     jsonb not null default '{}'::jsonb;
alter table broadcasts add column if not exists utm_campaign text  not null default '';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'broadcasts_mode_check') then
    alter table broadcasts add constraint broadcasts_mode_check check (mode in ('visual', 'html', 'template'));
  end if;
end $$;

-- When someone unsubscribed after a given broadcast (for the "unsubscribed" stat).
alter table broadcast_recipients add column if not exists unsubscribed_at timestamptz;

-- ---------------------------------------------------------------------------
-- Image library (files live in the public Storage bucket "email-images")
-- ---------------------------------------------------------------------------
create table if not exists images (
  id           uuid primary key default gen_random_uuid(),
  path         text not null unique,
  url          text not null,
  filename     text not null,
  size_bytes   int  not null,
  content_type text not null,
  created_at   timestamptz not null default now()
);
create index if not exists images_created_idx on images (created_at desc);

-- ---------------------------------------------------------------------------
-- Named short links (/go/book) and per-recipient tracked links (/go/_abc123...)
-- ---------------------------------------------------------------------------
create table if not exists short_links (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null,
  destination text not null,
  created_at  timestamptz not null default now()
);
create unique index if not exists short_links_slug_key on short_links (lower(slug));

-- One row per recipient + link in a sent email. The code starts with "_" so it can never
-- clash with a short-link slug.
create table if not exists tracked_links (
  code         text primary key,
  broadcast_id uuid references broadcasts(id) on delete cascade,
  lead_id      uuid references leads(id)      on delete cascade,
  url          text not null,
  is_test      boolean not null default false,   -- links in "Send test to me" emails: never counted
  created_at   timestamptz not null default now()
);
create index if not exists tracked_links_broadcast_idx on tracked_links (broadcast_id);

create table if not exists link_clicks (
  id            uuid primary key default gen_random_uuid(),
  lead_id       uuid references leads(id)       on delete cascade,
  broadcast_id  uuid references broadcasts(id)  on delete set null,
  short_link_id uuid references short_links(id) on delete cascade,
  url           text not null,
  clicked_at    timestamptz not null default now(),
  user_agent    text,
  is_bot        boolean not null default false,
  visitor       text                              -- one-way hash of IP + browser, to count unique anonymous clicks
);
create index if not exists link_clicks_broadcast_idx on link_clicks (broadcast_id) where not is_bot;
create index if not exists link_clicks_lead_idx      on link_clicks (lead_id);
create index if not exists link_clicks_when_idx      on link_clicks (clicked_at desc);
create index if not exists link_clicks_short_idx     on link_clicks (short_link_id);

-- ---------------------------------------------------------------------------
-- go_click(): the whole click in ONE database call (fast redirects).
-- Looks up the code, logs the click, returns the destination URL (or null).
-- A click is flagged as a bot when the browser looks like a scanner/crawler, or when it
-- lands within 10 seconds of the email being prepared for sending.
-- ---------------------------------------------------------------------------
create or replace function go_click(p_code text, p_ua text, p_visitor text, p_ua_bot boolean)
returns text language plpgsql as $$
declare
  t   tracked_links%rowtype;
  s   short_links%rowtype;
  bot boolean;
begin
  if left(p_code, 1) = '_' then
    select * into t from tracked_links where code = p_code;
    if not found then return null; end if;
    if t.is_test then return t.url; end if;
    bot := p_ua_bot or (now() - t.created_at) < interval '10 seconds';
    insert into link_clicks (lead_id, broadcast_id, url, user_agent, is_bot, visitor)
      values (t.lead_id, t.broadcast_id, t.url, left(coalesce(p_ua, ''), 500), bot, p_visitor);
    return t.url;
  end if;

  select * into s from short_links where lower(slug) = lower(p_code);
  if not found then return null; end if;
  insert into link_clicks (short_link_id, url, user_agent, is_bot, visitor)
    values (s.id, s.destination, left(coalesce(p_ua, ''), 500), p_ua_bot, p_visitor);
  return s.destination;
end $$;

-- A real (non-bot) click by a known lead: tag them "Clicked link" and add a line to their notes.
create or replace function on_link_click() returns trigger language plpgsql as $$
declare tag uuid; subj text;
begin
  if new.is_bot or new.lead_id is null then return new; end if;
  insert into tags (name, colour) values ('Clicked link', '#16a34a') on conflict (lower(name)) do nothing;
  select id into tag from tags where lower(name) = 'clicked link';
  insert into lead_tags (lead_id, tag_id) values (new.lead_id, tag) on conflict do nothing;
  select subject into subj from broadcasts where id = new.broadcast_id;
  insert into notes (lead_id, text)
    values (new.lead_id, 'Clicked ' || new.url || ' in ' || coalesce(subj, 'a broadcast'));
  return new;
end $$;

drop trigger if exists link_clicks_after_insert on link_clicks;
create trigger link_clicks_after_insert after insert on link_clicks
  for each row execute function on_link_click();

-- ---------------------------------------------------------------------------
-- Stats views. Bot clicks are excluded from every count.
-- ---------------------------------------------------------------------------
create or replace view broadcast_stats with (security_invoker = true) as
  select broadcast_id,
         count(*)                                                as total,
         count(*) filter (where status = 'sent')                 as sent,
         count(*) filter (where status in ('pending','sending')) as pending,
         count(*) filter (where status = 'failed')               as failed,
         count(*) filter (where status = 'skipped')              as skipped,
         count(*) filter (where unsubscribed_at is not null)     as unsubscribed
  from broadcast_recipients
  group by broadcast_id;

create or replace view broadcast_click_stats with (security_invoker = true) as
  select broadcast_id,
         count(*)                as total_clicks,
         count(distinct lead_id) as unique_clickers
  from link_clicks
  where not is_bot and broadcast_id is not null
  group by broadcast_id;

create or replace view broadcast_link_stats with (security_invoker = true) as
  select broadcast_id, url,
         count(*)                as clicks,
         count(distinct lead_id) as unique_clickers
  from link_clicks
  where not is_bot and broadcast_id is not null
  group by broadcast_id, url;

create or replace view short_link_stats with (security_invoker = true) as
  select short_link_id,
         count(*)                                           as total_clicks,
         count(distinct coalesce(lead_id::text, visitor))   as unique_clicks,
         max(clicked_at)                                    as last_click
  from link_clicks
  where not is_bot and short_link_id is not null
  group by short_link_id;

-- ---------------------------------------------------------------------------
-- Public Storage bucket for email images (2 MB, JPG/PNG/GIF/WebP). Uploads only happen
-- through the Netlify Function; the bucket has no write policies for the public.
-- ---------------------------------------------------------------------------
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('email-images', 'email-images', true, 2097152,
            array['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
    on conflict (id) do update
      set public = true, file_size_limit = 2097152,
          allowed_mime_types = array['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- New settings
-- ---------------------------------------------------------------------------
insert into settings (key, value) values
  ('include_contact_details', 'false'),   -- Google Sheet sync: off = no names/emails/WhatsApp
  ('sync_state',              ''),
  ('sync_last_at',            ''),
  ('sync_last_result',        ''),
  ('app_url',                 '')         -- remembered from the first send, for scheduled sending
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Security (same rules as before): RLS on, no public policies, backend role only.
-- ---------------------------------------------------------------------------
alter table images        enable row level security;
alter table short_links   enable row level security;
alter table tracked_links enable row level security;
alter table link_clicks   enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
