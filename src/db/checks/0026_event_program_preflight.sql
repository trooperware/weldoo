-- Read-only target checks before enabling the separate program flag.
select 'agenda_days_column' as check_name, exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='agenda_days' and data_type='jsonb' and is_nullable='NO' and column_default is not null) as passed
union all select 'speakers_column', exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='speakers' and data_type='jsonb' and is_nullable='NO' and column_default is not null)
union all select 'program_constraints', (select count(*)=3 from pg_constraint where conrelid='public.course_events'::regclass and convalidated and conname in ('course_events_agenda_days_check','course_events_speakers_check','course_events_program_type_check'))
union all select 'program_helper', to_regprocedure('public.valid_event_program(jsonb,text)') is not null
union all select 'event_rls', (select relrowsecurity from pg_class where oid='public.course_events'::regclass)
union all select 'centre_management', to_regprocedure('public.can_manage_academy(uuid)') is not null;
