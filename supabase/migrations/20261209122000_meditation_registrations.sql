-- World Meditation Day pre-registrations (Chin, 8 Dec 2026): the /meditation-day page asks for a first name, an email,
-- a country, an optional WhatsApp number and whether the person wants reminders, so the team can remind them before
-- Monday 21 December 2026 and show how many are coming with Kindness Forward. The livestream link itself comes from
-- Heartfulness's own registration (https://meditationday.global/en/), which the page sends people to next.
--
-- Visitors never touch this table directly: the meditation-register edge function validates and rate-limits each
-- sign-up, then writes it with the service role. Row level security is on with no policies, so nobody can read or write
-- it through the public API. The only public piece is meditation_registration_count(), which returns the total and
-- nothing else.
--
-- Written 9 Dec 2026 for the go-live round. NOT APPLIED yet: it ships with the next push of supabase/**.

create table if not exists public.meditation_registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  first_name text not null check (char_length(first_name) between 1 and 60),
  -- stored in lower case, one row per email: a second sign-up for the same email updates the first
  email text not null unique check (char_length(email) between 3 and 200 and email = lower(email)),
  country text not null check (char_length(country) between 1 and 80),
  -- with the country code, digits only after an optional +; null when not given
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+?[0-9]{7,15}$'),
  -- yes to reminders by email, and on WhatsApp when a number was given
  reminders boolean not null default false,
  -- ticked "I'd also like to pledge acts of kindness"
  pledge_interest boolean not null default false,
  language text not null default 'en' check (char_length(language) between 2 and 5),
  -- where they came from (our own campaign tags), as on pledges
  utm_source text check (utm_source is null or char_length(utm_source) <= 100),
  utm_medium text check (utm_medium is null or char_length(utm_medium) <= 100),
  utm_campaign text check (utm_campaign is null or char_length(utm_campaign) <= 100),
  utm_content text check (utm_content is null or char_length(utm_content) <= 100),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 200),
  -- a salted SHA-256 of the sender's network address (never the address itself), to spot repeat senders
  ip_hash text
);

comment on table public.meditation_registrations is
  'Pre-registrations for World Meditation Day with Heartfulness (21 Dec 2026) from /meditation-day. Written only by the meditation-register edge function (service role).';

create index if not exists meditation_registrations_created_idx
  on public.meditation_registrations (created_at desc);

alter table public.meditation_registrations enable row level security;

-- No policies on purpose: anon and authenticated get nothing; the service role bypasses RLS.
revoke all on table public.meditation_registrations from anon, authenticated;

-- The total, for the page ("1,234 people have pre-registered with us"). Returns a number and nothing else.
create or replace function public.meditation_registration_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint from public.meditation_registrations;
$$;

revoke all on function public.meditation_registration_count() from public;
grant execute on function public.meditation_registration_count() to anon, authenticated;

comment on function public.meditation_registration_count() is
  'Number of World Meditation Day pre-registrations, for the /meditation-day page. Exposes the total only.';
