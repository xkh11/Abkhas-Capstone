-- A project's monthly numbers can only cover months from its launch month up to the current month.
-- Run once in Supabase after 009_project_launch.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;

create or replace function public.project_metrics_in_launch_window()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    launched timestamptz;
begin
    select p.launched_at into launched
    from public.projects p
    where p.id = new.project_id and p.user_id = new.user_id;

    if launched is null then
        raise exception 'project % is not launched', new.project_id using errcode = '23514';
    end if;
    if new.month < date_trunc('month', launched)::date or new.month > date_trunc('month', now())::date then
        raise exception 'month % is outside % .. %', new.month, date_trunc('month', launched)::date, date_trunc('month', now())::date
            using errcode = '23514';
    end if;
    return new;
end;
$$;

drop trigger if exists project_metrics_in_launch_window on public.project_metrics;
create trigger project_metrics_in_launch_window
    before insert or update on public.project_metrics
    for each row execute function public.project_metrics_in_launch_window();

commit;
