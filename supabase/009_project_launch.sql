-- Project launch and its dashboard (project-dashboard.html).
-- launched_at: the day the founder pressed «إطلاق المشروع» on requirements.html after finishing every requirement.
-- project_metrics: the subscribers and revenue the founder records each month, drawn as the dashboard's two charts.
-- Run once in Supabase after 003_projects_table.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;

alter table public.projects add column if not exists launched_at timestamptz;

create table if not exists public.project_metrics (
    id              uuid primary key default gen_random_uuid(),
    project_id      uuid not null,
    user_id         uuid not null default auth.uid(),
    month           date not null check (extract(day from month) = 1),   -- first day of the month it covers
    subscribers     integer not null check (subscribers >= 0),
    revenue         numeric(14, 2) not null check (revenue >= 0),        -- ريال, that month
    created_at      timestamptz not null default now(),
    unique (project_id, month),
    foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);

create index if not exists project_metrics_project_month_idx on public.project_metrics (project_id, month);

alter table public.project_metrics enable row level security;
revoke all on public.project_metrics from public, anon, authenticated;
grant select, insert, update, delete on public.project_metrics to authenticated;

drop policy if exists project_metrics_owner on public.project_metrics;
create policy project_metrics_owner on public.project_metrics for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
commit;
