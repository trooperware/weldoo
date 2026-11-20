-- Read-only. After applying 0072 and 0073 every row must be true.
select '0072 guard function (invoker)' as check_name, exists(
  select 1 from pg_proc
  where oid = to_regprocedure('public.profiles_guard_privileged_columns()') and not prosecdef
) as passed
union all
select '0072 guard trigger enabled', exists(
  select 1 from pg_trigger
  where tgrelid = 'public.profiles'::regclass
    and tgname = 'profiles_guard_privileged_columns' and not tgisinternal and tgenabled <> 'D'
)
union all
select '0072 trigger fires on insert and on profile_type/status updates', exists(
  select 1 from information_schema.triggers
  where event_object_schema = 'public' and event_object_table = 'profiles'
    and trigger_name = 'profiles_guard_privileged_columns' and event_manipulation = 'INSERT'
) and exists(
  select 1 from information_schema.triggers
  where event_object_schema = 'public' and event_object_table = 'profiles'
    and trigger_name = 'profiles_guard_privileged_columns' and event_manipulation = 'UPDATE'
)
union all
select '0073 seven search indexes', count(*) = 7 from pg_indexes
where schemaname = 'public' and indexname in (
  'profiles_headline_trgm_idx', 'profiles_location_trgm_idx',
  'companies_sector_trgm_idx', 'companies_location_trgm_idx', 'companies_description_trgm_idx',
  'training_providers_location_trgm_idx', 'training_providers_description_trgm_idx')
union all
select '0073 indexes valid (not half-built)', not exists(
  select 1 from pg_index i join pg_class c on c.oid = i.indexrelid
  where c.relname like '%_trgm_idx' and not i.indisvalid
)
union all
select '0073 marketplace_categories RLS on', coalesce((select relrowsecurity from pg_class where oid = 'public.marketplace_categories'::regclass), false)
union all
select '0073 marketplace_categories read policy', exists(
  select 1 from pg_policies where schemaname = 'public' and tablename = 'marketplace_categories' and policyname = 'marketplace_categories_read'
);
