-- Investors (individuals) and founders meeting on Abkhas.
--   investor_profiles   what an investor looks for: fields, ticket range, a short bio
--   project_listings    what a founder chose to show investors about a launched project (the project itself stays private)
--   deals               one investor and one listed project: interest → meeting → offer → agreed → invested
--                       Abkhas moves no money: the investment happens outside it and both sides confirm it here.
--   investor_watchlist  listings an investor saved
-- Any account registered as an investor (user_metadata.type = 'investor') can browse open listings.
-- Run once in Supabase after 009_project_launch.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
begin;

create or replace function public.is_investor() returns boolean
language sql stable set search_path = '' as $$
    select coalesce((auth.jwt() -> 'user_metadata' ->> 'type') = 'investor', false)
$$;

-- ---------- investor profile ----------
create table if not exists public.investor_profiles (
    user_id      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
    interests    text[] not null default '{}',                 -- field codes (HR…) or fields the investor wrote
    ticket_min   numeric check (ticket_min >= 0),              -- ريال
    ticket_max   numeric check (ticket_max >= 0),
    city         text check (char_length(city) <= 60),
    bio          text check (char_length(bio) <= 500),
    updated_at   timestamptz not null default now(),
    check (ticket_min is null or ticket_max is null or ticket_max >= ticket_min)
);
drop trigger if exists investor_profiles_touch on public.investor_profiles;
create trigger investor_profiles_touch before update on public.investor_profiles
    for each row execute function public.touch_updated_at();
alter table public.investor_profiles enable row level security;
revoke all on public.investor_profiles from public, anon, authenticated;
grant select, insert, update, delete on public.investor_profiles to authenticated;
drop policy if exists investor_profiles_owner on public.investor_profiles;
create policy investor_profiles_owner on public.investor_profiles for all to authenticated
    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------- listings ----------
create table if not exists public.project_listings (
    project_id      uuid primary key,
    founder_id      uuid not null default auth.uid(),
    name            text not null check (char_length(name) between 1 and 120),
    pitch           text not null check (char_length(pitch) between 1 and 600),
    category        text,
    city            text,
    price           numeric,                                    -- ريال per user per month
    ask_amount      numeric not null check (ask_amount > 0),    -- ريال
    equity_percent  numeric not null check (equity_percent > 0 and equity_percent <= 100),
    use_of_funds    text check (char_length(use_of_funds) <= 600),
    show_metrics    boolean not null default true,              -- investors see the monthly subscribers and revenue
    launched_at     timestamptz,
    status          text not null default 'open' check (status in ('open', 'closed')),
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now(),
    foreign key (project_id, founder_id) references public.projects (id, user_id) on delete cascade
);
drop trigger if exists project_listings_touch on public.project_listings;
create trigger project_listings_touch before update on public.project_listings
    for each row execute function public.touch_updated_at();

-- ---------- deals ----------
create table if not exists public.deals (
    id                  uuid primary key default gen_random_uuid(),
    project_id          uuid not null references public.project_listings (project_id) on delete cascade,
    founder_id          uuid not null references auth.users (id) on delete cascade,
    investor_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
    project_name        text,
    status              text not null default 'interest'
                        check (status in ('interest', 'declined', 'meeting', 'offer', 'agreed', 'invested', 'withdrawn')),
    message             text check (char_length(message) <= 1000),          -- the investor's note with the interest
    investor_contact    jsonb,                                              -- { name, email, bio } given by the investor
    founder_contact     jsonb,                                              -- { name, email } given when the founder accepts
    meeting_at          timestamptz,
    amount              numeric check (amount > 0),                          -- ريال
    equity_percent      numeric check (equity_percent > 0 and equity_percent <= 100),
    terms               text check (char_length(terms) <= 1000),
    offered_by          text check (offered_by in ('investor', 'founder')),
    investor_confirmed  boolean not null default false,
    founder_confirmed   boolean not null default false,
    created_at          timestamptz not null default now(),
    updated_at          timestamptz not null default now(),
    unique (project_id, investor_id)
);
create index if not exists deals_founder_idx on public.deals (founder_id);
create index if not exists deals_investor_idx on public.deals (investor_id);

/* Who may do what. The investor: show interest, make or change an offer, accept the founder's counter-offer,
   withdraw, ask again after a refusal, confirm the investment. The founder: accept or decline the interest,
   accept / decline / counter an offer, confirm the investment. When both confirm, the deal is «invested». */
create or replace function public.deals_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    me uuid := auth.uid();
    actor text;
    listing public.project_listings%rowtype;
    offer_changed boolean;
begin
    if tg_op = 'INSERT' then
        select * into listing from public.project_listings where project_id = new.project_id;
        if listing.project_id is null or listing.status <> 'open' then
            raise exception 'this project is not open to investors' using errcode = '23514';
        end if;
        if not public.is_investor() then
            raise exception 'only investor accounts can show interest' using errcode = '42501';
        end if;
        if listing.founder_id = me then
            raise exception 'a founder cannot invest in their own project' using errcode = '23514';
        end if;
        new.investor_id := me;
        new.founder_id := listing.founder_id;
        new.project_name := listing.name;
        new.status := 'interest';
        new.founder_contact := null;
        new.meeting_at := null;
        new.amount := null; new.equity_percent := null; new.terms := null; new.offered_by := null;
        new.investor_confirmed := false; new.founder_confirmed := false;
        new.created_at := now(); new.updated_at := now();
        return new;
    end if;

    if new.id <> old.id or new.project_id <> old.project_id or new.founder_id <> old.founder_id
       or new.investor_id <> old.investor_id or new.created_at <> old.created_at
       or new.project_name is distinct from old.project_name then
        raise exception 'these fields cannot change' using errcode = '23514';
    end if;
    actor := case when me = old.investor_id then 'investor' when me = old.founder_id then 'founder' end;
    if actor is null then
        raise exception 'not part of this deal' using errcode = '42501';
    end if;
    if old.status = 'invested' then
        raise exception 'the investment is already confirmed' using errcode = '23514';
    end if;
    if actor = 'investor' and (new.founder_contact is distinct from old.founder_contact or new.founder_confirmed <> old.founder_confirmed) then
        raise exception 'the founder''s part' using errcode = '42501';
    end if;
    if actor = 'founder' and (new.investor_contact is distinct from old.investor_contact or new.message is distinct from old.message
       or new.investor_confirmed <> old.investor_confirmed) then
        raise exception 'the investor''s part' using errcode = '42501';
    end if;

    if new.status <> old.status and not (
        (actor = 'investor' and (
            (old.status in ('interest', 'meeting', 'offer', 'agreed') and new.status = 'withdrawn')
         or (old.status in ('meeting', 'offer') and new.status = 'offer')
         or (old.status = 'offer' and old.offered_by = 'founder' and new.status = 'agreed')
         or (old.status in ('declined', 'withdrawn') and new.status = 'interest')))
     or (actor = 'founder' and (
            (old.status = 'interest' and new.status in ('meeting', 'declined'))
         or (old.status = 'meeting' and new.status = 'declined')
         or (old.status = 'offer' and old.offered_by = 'investor' and new.status in ('agreed', 'declined', 'offer'))))
    ) then
        raise exception 'step % -> % is not allowed for the %', old.status, new.status, actor using errcode = '23514';
    end if;

    -- asking again after a refusal or a withdrawal starts over
    if old.status in ('declined', 'withdrawn') and new.status = 'interest' then
        new.founder_contact := null; new.meeting_at := null;
        new.amount := null; new.equity_percent := null; new.terms := null; new.offered_by := null;
        new.investor_confirmed := false; new.founder_confirmed := false;
    end if;
    if old.status = 'interest' and new.status = 'meeting' and new.founder_contact is null then
        raise exception 'accepting shares the founder''s contact' using errcode = '23514';
    end if;

    offer_changed := new.amount is distinct from old.amount or new.equity_percent is distinct from old.equity_percent
                     or new.terms is distinct from old.terms;
    if new.status = 'offer' and (old.status <> 'offer' or offer_changed) then
        if new.amount is null or new.equity_percent is null then
            raise exception 'an offer needs an amount and a share' using errcode = '23514';
        end if;
        new.offered_by := actor;                       -- the latest offer is the one this side made
    elsif offer_changed or new.offered_by is distinct from old.offered_by then
        raise exception 'the offer only changes with a new offer' using errcode = '23514';
    end if;

    if (new.investor_confirmed <> old.investor_confirmed or new.founder_confirmed <> old.founder_confirmed)
       and not (old.status = 'agreed' and new.status = 'agreed') then
        raise exception 'the investment is confirmed after an agreement' using errcode = '23514';
    end if;
    if new.status = 'agreed' and new.investor_confirmed and new.founder_confirmed then
        new.status := 'invested';
    end if;
    if new.meeting_at is distinct from old.meeting_at and new.status not in ('meeting', 'offer', 'agreed') then
        raise exception 'a meeting is set once the founder accepts' using errcode = '23514';
    end if;

    new.updated_at := now();
    return new;
end;
$$;
drop trigger if exists deals_guard on public.deals;
create trigger deals_guard before insert or update on public.deals
    for each row execute function public.deals_guard();

-- ---------- watchlist ----------
create table if not exists public.investor_watchlist (
    investor_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
    project_id   uuid not null references public.project_listings (project_id) on delete cascade,
    created_at   timestamptz not null default now(),
    primary key (investor_id, project_id)
);

-- ---------- row level security ----------
alter table public.project_listings enable row level security;
alter table public.deals enable row level security;
alter table public.investor_watchlist enable row level security;
revoke all on public.project_listings, public.deals, public.investor_watchlist from public, anon, authenticated;
grant select, insert, update, delete on public.project_listings, public.investor_watchlist to authenticated;
grant select, insert, update on public.deals to authenticated;

drop policy if exists project_listings_founder on public.project_listings;
create policy project_listings_founder on public.project_listings for all to authenticated
    using ((select auth.uid()) = founder_id) with check ((select auth.uid()) = founder_id);
drop policy if exists project_listings_investors on public.project_listings;
create policy project_listings_investors on public.project_listings for select to authenticated
    using ((status = 'open' and public.is_investor())
           or exists (select 1 from public.deals d where d.project_id = project_listings.project_id and d.investor_id = (select auth.uid())));

drop policy if exists deals_parties_select on public.deals;
create policy deals_parties_select on public.deals for select to authenticated
    using ((select auth.uid()) in (investor_id, founder_id));
drop policy if exists deals_investor_insert on public.deals;
create policy deals_investor_insert on public.deals for insert to authenticated
    with check ((select auth.uid()) = investor_id);
drop policy if exists deals_parties_update on public.deals;
create policy deals_parties_update on public.deals for update to authenticated
    using ((select auth.uid()) in (investor_id, founder_id)) with check ((select auth.uid()) in (investor_id, founder_id));

drop policy if exists investor_watchlist_owner on public.investor_watchlist;
create policy investor_watchlist_owner on public.investor_watchlist for all to authenticated
    using ((select auth.uid()) = investor_id) with check ((select auth.uid()) = investor_id);

-- investors read a listed project's monthly numbers when the founder shows them, and always once they invested
drop policy if exists project_metrics_investors on public.project_metrics;
create policy project_metrics_investors on public.project_metrics for select to authenticated
    using (exists (select 1 from public.project_listings l
                   where l.project_id = project_metrics.project_id and l.status = 'open' and l.show_metrics and public.is_investor())
        or exists (select 1 from public.deals d
                   where d.project_id = project_metrics.project_id and d.investor_id = (select auth.uid()) and d.status = 'invested'));

notify pgrst, 'reload schema';
commit;
