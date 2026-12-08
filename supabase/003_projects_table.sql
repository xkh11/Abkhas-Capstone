-- Projects in readable columns instead of one JSON blob.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Copies the projects and progress saved by 002_private_projects.sql (abkhas_projects, project_progress)
-- into public.projects and public.project_steps. The old tables are left untouched; drop them yourself
-- once the new ones look right (see the end of this file).
begin;

do $$
begin
    if to_regclass('public.projects') is not null and not exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'projects' and column_name = 'interview'
    ) then
        raise exception 'A different table named public.projects already exists. Rename it before running this file.';
    end if;

    if to_regclass('public.projects') is null then
        create table public.projects (
            id              uuid primary key default gen_random_uuid(),
            user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
            name            text,
            description     text,
            problem         text,
            category        text,                                -- category code, e.g. HR, ACC
            customers       text[] not null default '{}',
            features        text,
            capital         numeric check (capital >= 0),        -- SAR
            weekly_hours    integer check (weekly_hours between 0 and 168),
            city            text,
            tech_skills     text[] not null default '{}',
            business_skills text[] not null default '{}',
            timeline        text,                                -- months to first release: 3, 6, 12, 24
            stage           text,                                -- idea, proto, customers
            risk            text,                                -- low, mid, high
            status          text not null default 'in_progress' check (status in ('in_progress', 'done', 'launched')),
            interview       jsonb,                               -- Hur's questions: { index, answers } as the user saw them
            analysis        jsonb,                               -- the analysis result saved with the project
            score           numeric,
            score_source    text,                                -- model (backend) or snapshot (team scores in data.js)
            created_at      timestamptz not null default now(),
            updated_at      timestamptz not null default now(),
            unique (id, user_id)
        );

        -- One step per project setting: last opened section, roadmap and requirement checkboxes
        create table public.project_steps (
            project_id uuid not null,
            user_id    uuid not null,
            key        text not null,
            value      jsonb not null,
            updated_at timestamptz not null default now(),
            primary key (project_id, key),
            foreign key (project_id, user_id) references public.projects(id, user_id) on delete cascade
        );

        -- Copy the earlier projects once, on first creation, so reruns cannot restore deleted projects.
        if to_regclass('public.abkhas_projects') is not null then
            create temp table project_ids on commit drop as
            select user_id, id as old_id,
                   case when id ~* '^(idea-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                        then regexp_replace(id, '^idea-', '')::uuid else gen_random_uuid() end as new_id
            from public.abkhas_projects;

            insert into public.projects (id, user_id, name, description, problem, category, customers, features,
                capital, weekly_hours, city, tech_skills, business_skills, timeline, stage, risk,
                status, interview, analysis, score, score_source, created_at)
            select ids.new_id, p.user_id,
                p.data->>'name', p.data->>'desc', p.data->>'problem', p.data->>'category',
                case when jsonb_typeof(p.data->'customers') = 'array'
                     then array(select jsonb_array_elements_text(p.data->'customers')) else '{}' end,
                p.data->>'features',
                case when p.data->'details'->>'capital' ~ '^[0-9]+(\.[0-9]+)?$' then (p.data->'details'->>'capital')::numeric end,
                case when p.data->'details'->>'hours' ~ '^[0-9]{1,3}$' and (p.data->'details'->>'hours')::int <= 168
                     then (p.data->'details'->>'hours')::int end,
                p.data->'details'->>'city',
                case when jsonb_typeof(p.data->'details'->'tech') = 'array'
                     then array(select jsonb_array_elements_text(p.data->'details'->'tech')) else '{}' end,
                case when jsonb_typeof(p.data->'details'->'biz') = 'array'
                     then array(select jsonb_array_elements_text(p.data->'details'->'biz')) else '{}' end,
                p.data->'details'->>'timeline', p.data->'details'->>'stage', p.data->'details'->>'risk',
                case when p.data->>'status' in ('done', 'launched') then p.data->>'status' else 'in_progress' end,
                p.data->'intake', p.data->'analysis',
                case when jsonb_typeof(p.data->'score') = 'number' then (p.data->>'score')::numeric end,
                p.data->>'scoreSource',
                case when p.data->>'date' ~ '^\d{4}-\d{2}-\d{2}' then (p.data->>'date')::timestamptz else now() end
            from public.abkhas_projects as p
            join project_ids as ids on ids.user_id = p.user_id and ids.old_id = p.id
            on conflict (id) do nothing;

            if to_regclass('public.project_progress') is not null then
                insert into public.project_steps (project_id, user_id, key, value)
                select ids.new_id, old.user_id, old.key, old.value
                from public.project_progress as old
                join project_ids as ids on ids.user_id = old.user_id and ids.old_id = old.idea_id
                join public.projects as p on p.id = ids.new_id and p.user_id = old.user_id
                on conflict do nothing;
            end if;
        end if;
    end if;
end;
$$;

create index if not exists projects_user_updated_idx on public.projects (user_id, updated_at desc);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects
    for each row execute function public.touch_updated_at();
drop trigger if exists project_steps_touch on public.project_steps;
create trigger project_steps_touch before update on public.project_steps
    for each row execute function public.touch_updated_at();

alter table public.projects enable row level security;
alter table public.project_steps enable row level security;

revoke all on public.projects, public.project_steps from public, anon, authenticated;
grant select, insert, update, delete on public.projects, public.project_steps to authenticated;

-- Each signed-in user reads and changes only their own projects
drop policy if exists projects_owner on public.projects;
create policy projects_owner on public.projects for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists project_steps_owner on public.project_steps;
create policy project_steps_owner on public.project_steps for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
commit;

-- After checking that your projects appear in public.projects, the old tables can go:
-- drop table public.project_progress;
-- drop table public.abkhas_projects;
