-- The team's private numbers page (the website's /numbers). Simone, 28 Dec 2026.
-- Everything here is read and written by the team-numbers edge function only: the page itself holds no figures.

-- The figures the page shows, as one document. There is only ever one row.
create table if not exists public.team_numbers (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  saved_at timestamptz not null default now()
);

-- Who can open the page. Only the SHA-256 of a key is kept, and it is added by hand: neither a key nor its hash ever
-- goes in a file here.
create table if not exists public.team_numbers_keys (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  -- who holds it, e.g. 'Page link'
  label text not null check (char_length(label) between 1 and 80),
  -- true for the key the daily refresh saves new figures with
  can_save boolean not null default false,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  -- set this to close a link
  revoked_at timestamptz
);

alter table public.team_numbers enable row level security;
alter table public.team_numbers_keys enable row level security;
revoke all on table public.team_numbers, public.team_numbers_keys from anon, authenticated;
grant select, insert, update, delete on table public.team_numbers, public.team_numbers_keys to service_role;

comment on table public.team_numbers is 'The figures on the private /numbers page. Read and saved by the team-numbers edge function only.';
comment on table public.team_numbers_keys is 'SHA-256 of the keys that open /numbers. Set revoked_at to close one.';

-- Pictures and videos of the posts shown on the page. Private, with no storage policies: the function gives out links
-- to them that last a day.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-numbers', 'team-numbers', false, 26214400, array['image/webp', 'image/jpeg', 'image/png', 'video/mp4'])
on conflict (id) do nothing;
