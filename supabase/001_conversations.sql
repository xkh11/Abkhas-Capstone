-- The assistant's conversations. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Only the server reads and writes these tables, through DATABASE_URL (a direct database connection).
-- RLS is on with no policies, so the public anon key used by the website cannot read or change them.

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id text,                                   -- Supabase auth user id once the site sends it; empty for guests
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 8000),
  status text,                                    -- answered, insufficient, clarification ... (assistant only)
  sources jsonb not null default '[]'::jsonb,     -- the official sources cited in the answer
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, id);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
