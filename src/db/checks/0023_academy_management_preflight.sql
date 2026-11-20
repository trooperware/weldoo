-- Read-only checks. Run after applying 0023 in an authorized target environment.
select 'course_events_rls' as check_name, coalesce((select relrowsecurity from pg_class where oid='public.course_events'::regclass),false) as passed
union all select 'eligible_owner_helper', exists(select 1 from pg_proc where oid=to_regprocedure('public.can_manage_academy(uuid)') and prosecdef and proconfig @> array['search_path=public'])
union all select 'write_policies', (select count(*)=3 from pg_policies where schemaname='public' and tablename='course_events' and policyname in ('course_events_insert_provider_owner','course_events_update_provider_owner_or_admin','course_events_delete_provider_owner_or_admin') and coalesce(qual,with_check) like '%can_manage_academy%')
union all select 'organizer_trigger', exists(select 1 from pg_trigger where tgrelid='public.course_events'::regclass and tgname='course_events_protect_organizer' and tgenabled='O' and not tgisinternal);
