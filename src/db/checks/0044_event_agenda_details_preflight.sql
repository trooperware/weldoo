-- Read-only compatibility checks before enabling WELDOO_EVENT_AGENDA_V23_ENABLED.
select 'structured_agenda' as check_name, public.valid_event_program('[{"title":"Day","timeRange":"09:00 – 17:00","startTime":"09:00","endTime":"17:00","description":"Practice"}]'::jsonb,'days') as passed
union all select 'legacy_agenda', public.valid_event_program('[{"title":"Day","timeRange":"Morning"}]'::jsonb,'days')
union all select 'invalid_time_rejected', not public.valid_event_program('[{"title":"Day","timeRange":"","startTime":"29:00"}]'::jsonb,'days')
union all select 'unknown_field_rejected', not public.valid_event_program('[{"title":"Day","timeRange":"","extra":true}]'::jsonb,'days')
union all select 'event_rls', (select relrowsecurity from pg_class where oid='public.course_events'::regclass);
