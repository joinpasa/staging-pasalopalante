-- The newest individual pledges for the homepage globe's "latest pledges" strip (9 Dec 2026, Chin and Simone).
--
-- Public and session-free: returns only when the pledge was made, the person's first name (first word only,
-- trimmed, at most 20 characters, initial-capped) and the country they chose. Never a surname, email, phone,
-- message or pledge count. Organisation pledges are left out on purpose: a partner pledge (for example 144
-- million from one organisation) has no single country, so it would mislead on a map.
--
-- A first name that looks like an email address or contains digits is skipped, so a mistyped form can't put
-- contact details on the homepage.
--
-- Written as a file only on 9 Dec 2026; applied with the go-live (see D:/PKF/website-golive/CHANGES.md). The
-- website copes when this function is not there yet: the strip simply doesn't show.

create or replace function public.public_recent_pledges(_limit integer default 12)
returns table (created_at timestamptz, first_name text, country text)
language sql
stable
security definer
set search_path = public
as $$
  select c.created_at,
         initcap(left(split_part(regexp_replace(btrim(c.first_name), '\s+', ' ', 'g'), ' ', 1), 20)) as first_name,
         nullif(btrim(c.country), '') as country
    from public.commitments c
   where c.status = 'published'
     and c.type = 'individual'
     and coalesce(btrim(c.first_name), '') <> ''
     and c.first_name !~ '[@0-9]'
   order by c.created_at desc
   limit least(greatest(coalesce(_limit, 12), 1), 30);
$$;

revoke all on function public.public_recent_pledges(integer) from public;
grant execute on function public.public_recent_pledges(integer) to anon, authenticated;

comment on function public.public_recent_pledges(integer) is
  'Homepage live strip: newest individual pledges as (created_at, first name only, country). No surnames, emails or counts.';
