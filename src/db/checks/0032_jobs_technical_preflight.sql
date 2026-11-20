select 'rpc' as check_name,to_regprocedure('public.jobs_discovery_technical_page(jsonb,integer)') is not null as passed
union all select 'rls',(select relrowsecurity from pg_class where oid='public.jobs'::regclass)
union all select 'inspection_index',to_regclass('public.jobs_inspection_methods_published_idx') is not null
union all select 'role_constraint',exists(select 1 from pg_constraint where conname='jobs_roles_valid' and conrelid='public.jobs'::regclass);
