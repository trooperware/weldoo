select 'hidden_state_column' as check_name,exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='hidden_previous_status') as passed
union all select 'hidden_constraint',exists(select 1 from pg_constraint where conrelid='public.course_events'::regclass and conname='event_hidden_state' and convalidated)
union all select 'visibility_invoker',exists(select 1 from pg_proc where oid=to_regprocedure('public.set_event_visibility(uuid,boolean)') and not prosecdef)
union all select 'guest_cannot_change_visibility',not has_function_privilege('anon','public.set_event_visibility(uuid,boolean)','execute');
