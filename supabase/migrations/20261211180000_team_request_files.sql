-- Photos, files and more than one link on the team's private request form (Simone, 11 Dec 2026).

-- Where the files go. Private, with no storage policies: the team-request edge function hands out one-time upload
-- links to someone holding the form's private link, and puts signed links to the files in the email it sends.
insert into storage.buckets (id, name, public, file_size_limit)
values ('team-requests', 'team-requests', false, 52428800)
on conflict (id) do nothing;

alter table public.team_requests
  add column if not exists links text[] not null default '{}' check (cardinality(links) <= 5),
  -- [{ "path": "<in the team-requests bucket>", "name": "<what the sender called it>" }]
  add column if not exists files jsonb not null default '[]' check (jsonb_typeof(files) = 'array');

-- the single link becomes the first of several
update public.team_requests set links = array[link_url] where link_url is not null;
alter table public.team_requests drop column if exists link_url;
