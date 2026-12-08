begin;

do $$
begin
    if to_regclass('public.abkhas_projects') is null then
        create table public.abkhas_projects (
            user_id uuid not null references auth.users(id) on delete cascade,
            id text not null,
            data jsonb not null check (jsonb_typeof(data) = 'object'),
            primary key (user_id, id)
        );

        -- Copy legacy rows only on first creation so reruns cannot restore deleted projects.
        if to_regclass('public.user_ideas') is not null then
            insert into public.abkhas_projects (user_id, id, data)
            select owner.id, legacy.idea_id, legacy.data
            from public.user_ideas as legacy
            join auth.users as owner on owner.id::text = legacy.user_id
            where jsonb_typeof(legacy.data) = 'object';
        end if;
    end if;
end;
$$;

create table if not exists public.project_progress (
    user_id uuid not null,
    idea_id text not null,
    key text not null,
    value jsonb not null,
    primary key (user_id, idea_id, key),
    foreign key (user_id, idea_id) references public.abkhas_projects(user_id, id) on delete cascade
);

alter table public.abkhas_projects enable row level security;
alter table public.project_progress enable row level security;

revoke all on public.abkhas_projects, public.project_progress from public, anon, authenticated;
grant select, insert, update, delete on public.abkhas_projects, public.project_progress to authenticated;

drop policy if exists abkhas_projects_owner on public.abkhas_projects;
create policy abkhas_projects_owner on public.abkhas_projects for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
drop policy if exists abkhas_projects_owner_boundary on public.abkhas_projects;
create policy abkhas_projects_owner_boundary on public.abkhas_projects as restrictive for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists project_progress_owner on public.project_progress;
create policy project_progress_owner on public.project_progress for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
drop policy if exists project_progress_owner_boundary on public.project_progress;
create policy project_progress_owner_boundary on public.project_progress as restrictive for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
commit;
