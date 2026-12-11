-- Requests for the website and social media, from the team's private form (Edith, 11 Dec 2026): /requests on the
-- website, opened with a private link. The team-request edge function saves each one here and emails it on.
--
-- Nobody reads or writes these tables through the public API: row level security is on with no policies. The edge
-- function uses the service role. The address the requests are emailed to lives in team_request_links, never in the
-- code, because the repository is public.

create table if not exists public.team_request_links (
  -- a SHA-256 of the key in the private link, never the key itself
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  -- who the link was made for, e.g. 'Edith'
  label text not null check (char_length(label) between 1 and 80),
  -- where the requests are emailed
  notify_email text not null check (char_length(notify_email) between 3 and 200),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  -- set to close the link
  revoked_at timestamptz
);

alter table public.team_request_links enable row level security;
revoke all on table public.team_request_links from anon, authenticated;
grant select, insert, update, delete on table public.team_request_links to service_role;

comment on table public.team_request_links is
  'Private links to the team''s request form (/requests), and where each one''s requests are emailed. Set revoked_at to close one.';

create table if not exists public.team_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- which private link it came through (its label)
  link_label text not null check (char_length(link_label) between 1 and 80),
  name text not null check (char_length(name) between 1 and 80),
  area text not null check (area in ('website', 'social', 'other')),
  message text not null check (char_length(message) between 1 and 4000),
  link_url text check (link_url is null or (char_length(link_url) <= 600 and link_url ~* '^https?://')),
  needed_by date
);

create index if not exists team_requests_created_idx on public.team_requests (created_at desc);

alter table public.team_requests enable row level security;
revoke all on table public.team_requests from anon, authenticated;
grant select, insert, update, delete on table public.team_requests to service_role;

comment on table public.team_requests is
  'Website and social media requests from the team via /requests. Written only by the team-request edge function (service role).';
