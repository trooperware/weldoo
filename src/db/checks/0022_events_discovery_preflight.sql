-- Read-only: all rows should be true before enabling the server rollout flag.
select 'metadata_columns' as check_name, count(*)=3 as passed
from information_schema.columns
where table_schema='public' and table_name='course_events' and column_name in ('event_country','event_city','event_language')
union all
select 'invoker_function', exists(
  select 1 from pg_proc where oid=to_regprocedure('public.events_discovery_page(text,text,text,text,text,text,text,date,date,date,boolean,integer)') and not prosecdef
)
union all
select 'discovery_indexes', count(*)=5 from pg_indexes
where schemaname='public' and indexname in ('course_events_discovery_order_idx','course_events_discovery_country_idx','course_events_discovery_city_idx','course_events_discovery_language_idx','course_events_discovery_search_idx')
union all
select 'table_rls', coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.course_events')),false);
