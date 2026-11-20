begin;
-- Reuse validated agenda/speaker/address data for courses; keep event audience separate.
alter table public.course_events drop constraint course_events_content_type_check;
alter table public.course_events add constraint course_events_content_type_check check(type='sector_event' or cardinality(audience_roles)=0);
alter table public.course_events drop constraint course_events_program_type_check;
alter table public.course_events add constraint course_events_program_type_check check(type in ('sector_event','in_person_course','workshop','webinar') or (agenda_days='[]'::jsonb and speakers='[]'::jsonb));
alter table public.course_events drop constraint course_events_address_check;
alter table public.course_events add constraint course_events_address_check check (
 event_address is null or (event_address=btrim(event_address) and char_length(event_address) between 1 and 240 and event_address !~ '[[:cntrl:]]' and event_address !~ '^[[:space:]]*$' and type in ('sector_event','in_person_course','workshop') and nullif(btrim(online_url),'') is null and coalesce(btrim(location),'')<>'Online')
);
commit;
