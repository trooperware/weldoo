-- Network directory search uses `ilike '%term%'` across several columns
-- (src/lib/network/queries.ts). Only profiles.display_name, companies.name and
-- training_providers.name had trigram indexes, so the other OR branches forced
-- sequential scans. Trigram GIN indexes let Postgres answer each branch with a
-- bitmap index scan.
--
-- Also enables RLS on marketplace_categories (reference data that the Supabase
-- linter flags while it is exposed through PostgREST without RLS).
--
-- Index builds briefly block writes on these tables. On a large production
-- database, run each statement as `create index concurrently` outside a
-- transaction instead of applying this file as a whole.
begin;

create extension if not exists pg_trgm;

create index if not exists profiles_headline_trgm_idx on public.profiles using gin (headline gin_trgm_ops);
create index if not exists profiles_location_trgm_idx on public.profiles using gin (location gin_trgm_ops);

create index if not exists companies_sector_trgm_idx on public.companies using gin (sector gin_trgm_ops);
create index if not exists companies_location_trgm_idx on public.companies using gin (location gin_trgm_ops);
create index if not exists companies_description_trgm_idx on public.companies using gin (description gin_trgm_ops);

create index if not exists training_providers_location_trgm_idx on public.training_providers using gin (location gin_trgm_ops);
create index if not exists training_providers_description_trgm_idx on public.training_providers using gin (description gin_trgm_ops);

alter table public.marketplace_categories enable row level security;
drop policy if exists marketplace_categories_read on public.marketplace_categories;
create policy marketplace_categories_read on public.marketplace_categories
for select to authenticated using (true);

commit;
