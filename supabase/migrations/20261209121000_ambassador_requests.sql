-- Ambassador requests (Edith, 9 Dec 2026): ambassadors send the team a feature request, a suggestion, a question
-- or anything else from /ambassadors/request on the website. Each one is saved here and emailed to the team inbox
-- (teampkf@passkindnessforward.com) by the ambassador-request edge function.
--
-- Visitors never touch this table directly: the edge function validates and rate-limits the request, then inserts
-- it with the service role. Row level security is on with no policies for anon or signed-in users, so nobody can
-- read or write it through the public API; the team reads it in the Supabase dashboard (or a future hub view).

create table if not exists public.ambassador_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  country text check (country is null or char_length(country) <= 80),
  kind text not null check (kind in ('feature', 'suggestion', 'question', 'other')),
  message text not null check (char_length(message) between 10 and 2000),
  link_url text check (link_url is null or (char_length(link_url) <= 600 and link_url ~* '^https?://')),
  -- new -> seen -> done (or declined); the team moves it along by hand
  status text not null default 'new' check (status in ('new', 'seen', 'done', 'declined')),
  -- a salted SHA-256 of the sender's network address (never the address itself), to spot repeat senders
  ip_hash text
);

comment on table public.ambassador_requests is
  'Feature requests, suggestions and questions from ambassadors via /ambassadors/request. Written only by the ambassador-request edge function (service role).';

create index if not exists ambassador_requests_status_created_idx
  on public.ambassador_requests (status, created_at desc);

alter table public.ambassador_requests enable row level security;

-- No policies on purpose: anon and authenticated get nothing; the service role bypasses RLS.
revoke all on table public.ambassador_requests from anon, authenticated;
