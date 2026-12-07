-- OPTIONAL. Only if the team decided to delete the older tables (README "next steps" item 4).
-- The server does not use them: it reads market data from members/ and keeps its own data in
-- conversations, messages, user_ideas and user_saved (001 and 002).
-- Deleting is permanent. Look at Table Editor first, and remove from this list any table you want to keep.
-- Then: SQL Editor -> New query -> paste -> Run.

drop table if exists public.assistant_logs;
drop table if exists public.rag_chunks;
drop table if exists public.ideas;
drop table if exists public.experiments;
drop table if exists public.demand_forecasts;
drop table if exists public.top_complaints;
drop table if exists public.category_scores;
drop table if exists public.support_programs;
drop table if exists public.obligations;
drop table if exists public.trends_monthly;
drop table if exists public.reviews;
drop table if exists public.product_categories;
drop table if exists public.products;
drop table if exists public.categories;
