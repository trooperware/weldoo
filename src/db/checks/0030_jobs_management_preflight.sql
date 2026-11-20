select 'company_guard' as check_name,to_regprocedure('public.can_manage_jobs(uuid)') is not null as passed
union all select 'professional_guard',to_regprocedure('public.can_apply_jobs()') is not null
union all select 'job_identity_trigger',exists(select 1 from pg_trigger where tgrelid='public.jobs'::regclass and tgname='jobs_protect_identity' and not tgisinternal)
union all select 'application_content_trigger',exists(select 1 from pg_trigger where tgrelid='public.job_applications'::regclass and tgname='job_applications_protect_content' and not tgisinternal);
