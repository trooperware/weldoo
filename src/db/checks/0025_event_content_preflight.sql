-- Read-only checks for the intended target before enabling the separate feature flag.
select 'audience_column' as check_name, exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='audience_roles' and is_nullable='NO' and column_default is not null) as passed
union all select 'expectations_column', exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='expectations' and is_nullable='NO' and column_default is not null)
union all select 'content_constraints', (select count(*)=3 from pg_constraint where conrelid='public.course_events'::regclass and convalidated and conname in ('course_events_audience_roles_check','course_events_expectations_check','course_events_content_type_check'))
union all select 'content_helpers', to_regprocedure('public.valid_event_expectations(text[])') is not null and to_regprocedure('public.unique_event_roles(text[])') is not null
union all select 'event_rls', (select relrowsecurity from pg_class where oid='public.course_events'::regclass)
union all select 'centre_management', to_regprocedure('public.can_manage_academy(uuid)') is not null;
