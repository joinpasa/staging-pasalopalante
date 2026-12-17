-- BI Leads: example tags and TEST leads. Optional. Run after 001_init.sql.
-- Everything here is test data: the leads use example.com addresses, are tagged
-- "Test data", have marketing consent OFF (so they can never receive a broadcast),
-- and can be deleted in one go (see the bottom of this file).

insert into tags (name, colour) values
  ('Hot lead',        '#dc2626'),
  ('Distillery',      '#7c3aed'),
  ('Brewery',         '#d97706'),
  ('Non-alcoholic',   '#059669'),
  ('UAE',             '#0891b2'),
  ('Newsletter',      '#2563eb'),
  ('Test data',       '#64748b')
on conflict (lower(name)) do nothing;

with new_leads as (
  insert into leads (name, email, whatsapp, source_id, stage, marketing_consent, next_follow_up, details)
  select v.name, v.email, v.whatsapp, s.id, v.stage, false, v.follow_up, '{"test_data": true}'::jsonb
  from (values
    ('TEST Alex Sample',   'test.alex@example.com',   '+44 7700 900001', 'UK website contact form',        'New',     current_date),
    ('TEST Priya Example', 'test.priya@example.com',  '+971 50 000 0002','UAE website contact form',       'New',     current_date - 2),
    ('TEST Sam Demo',      'test.sam@example.com',    '',                'Drink Development Guide download','Won',     null::date),
    ('TEST Jo Placeholder','test.jo@example.com',     '',                'Referral',                        'Dropped', null::date)
  ) as v(name, email, whatsapp, source, stage, follow_up)
  join sources s on lower(s.name) = lower(v.source)
  on conflict (email) do nothing
  returning id, email
)
insert into lead_tags (lead_id, tag_id)
select l.id, t.id
from new_leads l
join tags t on lower(t.name) = 'test data'
on conflict do nothing;

insert into notes (lead_id, text)
select id, 'TEST NOTE: example lead created from seed.sql. Safe to delete.'
from leads where details->>'test_data' = 'true' and email = 'test.alex@example.com';

-- To remove all test data later, run:
--   delete from leads where details->>'test_data' = 'true';
--   delete from tags  where lower(name) = 'test data';
