-- Each logged-in user's projects (ideas) and saved categories. Run once, after 001_conversations.sql:
-- Supabase -> SQL Editor -> New query -> paste -> Run.
-- Only the server reads and writes these tables, through DATABASE_URL, after it checks the user's login token.
-- RLS is on with no policies, so the public anon key used by the website cannot read or change them.
-- New names (user_ideas, user_saved) so they never clash with an older "ideas" table.

create table if not exists public.user_ideas (
  user_id    text not null,                      -- Supabase auth user id
  idea_id    text not null check (idea_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data       jsonb not null,                     -- the project exactly as the site keeps it
  updated_at timestamptz not null default now(),
  primary key (user_id, idea_id)
);

create index if not exists user_ideas_recent_idx on public.user_ideas (user_id, updated_at desc);

create table if not exists public.user_saved (
  user_id    text primary key,
  codes      jsonb not null default '[]'::jsonb, -- saved category codes, e.g. ["PM","ACC"]
  updated_at timestamptz not null default now()
);

alter table public.user_ideas enable row level security;
alter table public.user_saved enable row level security;
