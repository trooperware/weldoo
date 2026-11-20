-- Read-only readiness checks. Run before enabling Academy discovery in a future deployment.
select 'academy_course_metadata_columns' as check_name,
 count(*)=2 as passed from information_schema.columns
 where table_schema='public' and table_name='course_events' and column_name in ('course_roles','course_language')
union all
select 'academy_course_metadata_constraints',count(*)=3 from pg_constraint
 where conrelid='public.course_events'::regclass and conname in ('course_events_course_roles_check','course_events_course_language_check','course_events_course_metadata_type_check')
union all
select 'academy_rpc_security_invoker',coalesce((select not prosecdef from pg_proc where oid=to_regprocedure('public.academy_discovery_page(jsonb,integer)')),false)
union all
select 'academy_rpc_public_roles',coalesce(has_function_privilege('anon',to_regprocedure('public.academy_discovery_page(jsonb,integer)'),'EXECUTE') and has_function_privilege('authenticated',to_regprocedure('public.academy_discovery_page(jsonb,integer)'),'EXECUTE'),false)
union all
select 'academy_rls_enabled',relrowsecurity from pg_class where oid='public.course_events'::regclass
union all
select 'academy_indexes',bool_and(to_regclass('public.'||name) is not null)
 from unnest(array['academy_published_order_idx','academy_search_idx','academy_location_idx','academy_type_level_language_idx','academy_roles_idx','academy_topics_idx','academy_processes_idx','training_providers_academy_name_idx']) name;
