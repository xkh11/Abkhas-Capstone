-- Name the user types when an event's category is «أخرى» (other).
-- Run once in Supabase after 007_event_category.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;
alter table public.calendar_events add column if not exists category_label text
    check (category_label is null or char_length(category_label) between 1 and 60);
notify pgrst, 'reload schema';
commit;
