select 'rpc' as check_name,to_regprocedure('public.jobs_discovery_page(jsonb,integer)') is not null as passed
union all select 'job_rls',(select relrowsecurity from pg_class where oid='public.jobs'::regclass)
union all select 'search_index',to_regclass('public.jobs_discovery_text_idx') is not null
union all select 'page_index',to_regclass('public.jobs_published_order_idx') is not null;
