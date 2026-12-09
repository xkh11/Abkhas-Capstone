-- The idea improvement the founder approved (features to add, problems to solve, price, launch month, segment).
-- Run once in Supabase after 003_projects_table.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;
alter table public.projects add column if not exists improvement jsonb;
notify pgrst, 'reload schema';
commit;
