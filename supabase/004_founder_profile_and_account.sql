-- Founder profile (skills, experience, interests, capital, hours) and account deletion.
-- Run once in Supabase after 003_projects_table.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;

-- One row per founder: what the profile page asks, used to rank opportunities (/api/recommend)
create table if not exists public.founder_profiles (
    user_id      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
    skills       text[] not null default '{}',     -- names from /api/skills, e.g. تطوير ويب
    experience   text[] not null default '{}',     -- category codes the founder has worked in, e.g. HR
    interests    text[] not null default '{}',     -- category codes the founder wants to work in
    capital      numeric check (capital >= 0),     -- SAR
    weekly_hours integer check (weekly_hours between 1 and 80),
    updated_at   timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

drop trigger if exists founder_profiles_touch on public.founder_profiles;
create trigger founder_profiles_touch before update on public.founder_profiles
    for each row execute function public.touch_updated_at();

alter table public.founder_profiles enable row level security;
revoke all on public.founder_profiles from public, anon, authenticated;
grant select, insert, update, delete on public.founder_profiles to authenticated;

drop policy if exists founder_profiles_owner on public.founder_profiles;
create policy founder_profiles_owner on public.founder_profiles for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

-- Deletes the signed-in user's account and everything saved for it.
-- Projects, project steps and the founder profile go with the account (on delete cascade);
-- the assistant's conversations keep user_id as text, so they are removed here.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
    uid uuid := auth.uid();
begin
    if uid is null then
        raise exception 'Not signed in' using errcode = '42501';
    end if;
    if to_regclass('public.conversations') is not null then
        execute 'delete from public.conversations where user_id = $1' using uid::text;
    end if;
    delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

notify pgrst, 'reload schema';
commit;
