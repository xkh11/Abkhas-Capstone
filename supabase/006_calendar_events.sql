-- Calendar events and reminders (calendar.html, and the bell beside each government requirement).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;

create table if not exists public.calendar_events (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
    title           text not null check (char_length(title) between 1 and 200),
    notes           text check (char_length(notes) <= 1000),
    starts_at       timestamptz not null,
    remind          boolean not null default false,          -- «ذكرني»: shown in the home page's upcoming tasks
    kind            text not null default 'event' check (kind in ('event', 'requirement')),
    project_id      uuid references public.projects(id) on delete cascade,
    requirement     integer,                                 -- government requirement step (requirements.html)
    created_at      timestamptz not null default now()
);

create index if not exists calendar_events_user_start_idx on public.calendar_events (user_id, starts_at);

alter table public.calendar_events enable row level security;
revoke all on public.calendar_events from public, anon, authenticated;
grant select, insert, update, delete on public.calendar_events to authenticated;

drop policy if exists calendar_events_owner on public.calendar_events;
create policy calendar_events_owner on public.calendar_events for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
commit;
