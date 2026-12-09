-- Event category on the calendar (اجتماع، موعد نهائي، مهمة، متابعة، أخرى).
-- Run once in Supabase after 006_calendar_events.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Official days (اليوم الوطني، يوم التأسيس، الأعياد…) are not stored: the site computes them, so nobody can change them.
begin;
alter table public.calendar_events add column if not exists category text not null default 'other';
alter table public.calendar_events drop constraint if exists calendar_events_category_check;
alter table public.calendar_events add constraint calendar_events_category_check
    check (category in ('meeting', 'deadline', 'task', 'followup', 'other'));
notify pgrst, 'reload schema';
commit;
