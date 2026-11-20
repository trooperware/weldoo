-- Read-only. Run before and after migration 0072.
-- 1) Every admin profile must be one you created on purpose. Any other row
--    may be a self-escalated account: demote it and review its activity.
select id, display_name, status, created_at, updated_at
from public.profiles
where profile_type = 'admin'
order by updated_at desc;

-- 2) After applying 0072, all rows should be true.
select 'guard_function' as check_name, exists(
  select 1 from pg_proc
  where oid = to_regprocedure('public.profiles_guard_privileged_columns()') and not prosecdef
) as passed
union all
select 'guard_trigger', exists(
  select 1 from pg_trigger
  where tgrelid = to_regclass('public.profiles')
    and tgname = 'profiles_guard_privileged_columns' and not tgisinternal and tgenabled <> 'D'
)
union all
select 'profiles_rls', coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.profiles')), false);
