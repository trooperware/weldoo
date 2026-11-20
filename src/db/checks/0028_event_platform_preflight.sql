-- Read-only checks before enabling the independent platform flag.
select 'platform_column' as check_name, exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='event_platform' and data_type='text' and is_nullable='YES') as passed
union all select 'platform_constraint', exists(select 1 from pg_constraint where conrelid='public.course_events'::regclass and conname='course_events_platform_check' and convalidated)
union all select 'event_rls', (select relrowsecurity from pg_class where oid='public.course_events'::regclass)
union all select 'centre_management', to_regprocedure('public.can_manage_academy(uuid)') is not null;
