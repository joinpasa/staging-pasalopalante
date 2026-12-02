-- /media groups news coverage by the event or story it belongs to (Argie,
-- 2 Dec 2026: "collate all the articles by event title"). The PKF_Media
-- sheet gets two new columns after Internal Notes, so no older column moves:
--   O "Event"    -> event     (English label, e.g. "11/11: Pause for Love")
--   P "Event ES" -> event_es  (Spanish label; blank = use the English one)
-- Mirrored by sync-media like every other column. Rows with no event show
-- under "More coverage" on the page.
alter table public.media_entries
  add column if not exists event text,
  add column if not exists event_es text;
