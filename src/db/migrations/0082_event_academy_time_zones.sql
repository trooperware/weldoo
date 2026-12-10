-- Existing rows keep their historical clocks and free-text ranges.
begin;
create function public.valid_agenda_instants(item jsonb) returns boolean
language plpgsql immutable set search_path=pg_catalog as $$
declare k text; v text; clock_key text;
begin
  foreach k in array array['startUtc','endUtc'] loop
    if item ? k then
      v:=item->>k;
      clock_key:=case k when 'startUtc' then 'startTime' else 'endTime' end;
      if jsonb_typeof(item->k) is distinct from 'string' or v !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-2][0-9]:[0-5][0-9]:[0-5][0-9]([.][0-9]{1,6})?Z$'
        or substring(v,12,5) is distinct from item->>clock_key then return false; end if;
      perform v::timestamptz;
    end if;
  end loop;
  return not (item ? 'startUtc' and item ? 'endUtc') or (item->>'endUtc')::timestamptz >= (item->>'startUtc')::timestamptz;
exception when datetime_field_overflow or invalid_datetime_format then return false;
end $$;
create or replace function public.valid_event_program(items jsonb, kind text) returns boolean
language plpgsql immutable set search_path=public,pg_temp as $$
declare item jsonb; slot jsonb; primary_key text; secondary_key text; max_rows integer; primary_limit integer; secondary_limit integer; allowed_keys text[]; extra_key text;
begin
  if kind='days' then
    primary_key:='title'; secondary_key:='timeRange'; max_rows:=14; primary_limit:=180; secondary_limit:=80;
  elsif kind='speakers' then
    primary_key:='name'; secondary_key:='role'; max_rows:=24; primary_limit:=120; secondary_limit:=180;
  else return false; end if;
  if items is null or jsonb_typeof(items)<>'array' then return false; end if;
  if jsonb_array_length(items)>max_rows then return false; end if;
  for item in select value from jsonb_array_elements(items) loop
    if jsonb_typeof(item)<>'object' then return false; end if;
    allowed_keys:=array[primary_key,secondary_key];
    if kind='days' then allowed_keys:=allowed_keys||array['startTime','endTime','description','slots','startUtc','endUtc']; else allowed_keys:=allowed_keys||array['photoPath']; end if;
    if kind='speakers' and item ? 'photoPath' and (jsonb_typeof(item->'photoPath') is distinct from 'string' or (item->>'photoPath') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$') then return false; end if;
    if (item-allowed_keys)<>'{}'::jsonb
       or jsonb_typeof(item->primary_key) is distinct from 'string'
       or jsonb_typeof(item->secondary_key) is distinct from 'string' then return false; end if;
    if char_length(item->>primary_key) not between 1 and primary_limit
       or char_length(item->>secondary_key)>secondary_limit
       or item->>primary_key<>btrim(item->>primary_key)
       or item->>secondary_key<>btrim(item->>secondary_key)
       or (item->>primary_key) ~ '^[[:space:]]*$' then return false; end if;
    if kind='days' then
      if not public.valid_agenda_instants(item) then return false; end if;
      if item ? 'slots' then
        if jsonb_typeof(item->'slots') <> 'array' then return false; end if;
        if jsonb_array_length(item->'slots') = 0 then return false; end if;
        for slot in select value from jsonb_array_elements(item->'slots') loop
          if jsonb_typeof(slot)<>'object' then return false; end if;
          if not public.valid_agenda_instants(slot) then return false; end if;
          if (slot-array['startTime','endTime','description','startUtc','endUtc'])<>'{}'::jsonb then return false; end if;
          foreach extra_key in array array['startTime','endTime'] loop
            if jsonb_typeof(slot->extra_key) is distinct from 'string' or
               (slot->>extra_key <> '' and slot->>extra_key !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then return false; end if;
          end loop;
          if slot ? 'description' and (jsonb_typeof(slot->'description') <> 'string' or char_length(slot->>'description')>2000) then return false; end if;
        end loop;
      end if;
      foreach extra_key in array array['startTime','endTime','description'] loop
        if item ? extra_key then
          if jsonb_typeof(item->extra_key) is distinct from 'string' or item->>extra_key<>btrim(item->>extra_key) then return false; end if;
          if extra_key='description' then
            if char_length(item->>extra_key)>2000 then return false; end if;
          elsif item->>extra_key<>'' and (item->>extra_key) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return false;
          end if;
        end if;
      end loop;
    end if;
  end loop;
  return true;
end $$;

create function public.events_local_page(
  filter_query text default null, filter_mode text[] default null,
  filter_country text[] default null, filter_city text[] default null, filter_language text[] default null,
  filter_location text default null, filter_topic text default null,
  date_from date default null, date_to date default null,
  calendar_month date default current_date, calendar_view boolean default false,
  page_number integer default 1, viewer_zone text default 'UTC', start_only boolean default false
) returns jsonb language plpgsql stable security invoker set search_path = public, pg_temp as $$
declare result jsonb;
begin
  if page_number is null or page_number not between 1 and 10000 or exists(select 1 from unnest(filter_mode) v where v is null or v not in ('virtual','in_person'))
    or (date_from is not null and date_to is not null and date_from > date_to)
    or char_length(coalesce(filter_query,'')) > 120 or exists(select 1 from unnest(filter_city) v where v is null or char_length(v) > 120)
    or char_length(coalesce(filter_location,'')) > 180 or char_length(coalesce(filter_topic,'')) > 100
    or exists(select 1 from unnest(filter_country) v where v is null or v !~ '^[A-Z]{2}$')
    or exists(select 1 from unnest(filter_language) v where v is null or v !~ '^[a-z]{2}$')
    or calendar_month is null or calendar_month < date '1900-01-01' or calendar_month >= date '2101-01-01'
    or (date_from is not null and date_from not between date '1900-01-01' and date '2100-12-31')
    or (date_to is not null and date_to not between date '1900-01-01' and date '2100-12-31')
    or greatest(cardinality(filter_mode),cardinality(filter_country),cardinality(filter_city),cardinality(filter_language)) > 249
  then raise exception 'Invalid event discovery selection' using errcode='22023'; end if;
  with filtered as not materialized (
    select e.*
    from public.course_events e
    where e.status='published' and e.type='sector_event'
      and (coalesce(e.ends_at,e.starts_at) is null or coalesce(e.ends_at,e.starts_at) > now())
      and (filter_mode is null or ('virtual'=any(filter_mode) and (nullif(btrim(e.online_url),'') is not null or e.location='Online'))
        or ('in_person'=any(filter_mode) and nullif(btrim(e.online_url),'') is null and e.location is distinct from 'Online'))
      and (filter_query is null or (e.title || ' ' || e.description || ' ' || coalesce(e.location,'')) ilike '%' || replace(replace(replace(filter_query,'\','\\'),'%','\%'),'_','\_') || '%')
      and (filter_country is null or e.event_country=any(filter_country))
      and (filter_city is null or lower(e.event_city)=any(array(select lower(v) from unnest(filter_city) v)))
      and (filter_language is null or e.event_language=any(filter_language))
      and (filter_location is null or e.location ilike '%' || replace(replace(replace(filter_location,'\','\\'),'%','\%'),'_','\_') || '%')
      and (filter_topic is null or e.topics @> array[filter_topic])
      and (date_from is null or (e.starts_at is not null and (case when not start_only or calendar_view then greatest(e.starts_at,coalesce(e.ends_at,e.starts_at)-interval '1 microsecond') else e.starts_at end) >= (date_from::timestamp at time zone viewer_zone)))
      and (date_to is null or e.starts_at < ((date_to+1)::timestamp at time zone viewer_zone))
  ), month_bounds as (
    select date_trunc('month',calendar_month::timestamp)::date as first_day,
      (date_trunc('month',calendar_month::timestamp)+interval '1 month')::date as next_month
  ), page_rows as (
    select e.id,e.type,e.level,e.title,e.description,e.topics,e.welding_processes,e.location,e.online_url,e.external_registration_url,e.starts_at,e.ends_at,e.duration_text,e.capacity,e.price_text,e.published_at,e.created_at,e.event_country,e.event_city,e.event_language,
      case when p.id is null then null else jsonb_build_object('id',p.id,'name',p.name,'location',p.location,'logo_url',p.logo_url) end as provider
    from (select * from filtered order by starts_at asc nulls last,published_at desc nulls last,id limit 12 offset (page_number-1)*12) e
    left join public.training_providers p on p.id=e.training_provider_id
    order by e.starts_at asc nulls last,e.published_at desc nulls last,e.id
  ), month_events as materialized (
    select e.id, e.title, e.starts_at, (e.starts_at at time zone viewer_zone)::date as day
    from filtered e cross join month_bounds b
    where calendar_view and e.starts_at >= (b.first_day::timestamp at time zone viewer_zone)
      and e.starts_at < (b.next_month::timestamp at time zone viewer_zone)
      and (date_from is null or e.starts_at >= (date_from::timestamp at time zone viewer_zone))
  ), calendar_rows as (
    select day, id, title, row_number() over(partition by day order by starts_at,id) as position
    from month_events
  ), day_groups as (
    select day,count(*) as count,jsonb_agg(jsonb_build_object('id',id,'title',title) order by position) filter(where position<=3) as events from calendar_rows group by day order by day
  )
  select jsonb_build_object(
    'items',coalesce((select jsonb_agg(to_jsonb(p)) from page_rows p),'[]'::jsonb),
    'totalCount',(select count(*) from filtered),'page',page_number,
    'days',coalesce((select jsonb_agg(to_jsonb(d)) from day_groups d),'[]'::jsonb),
    'monthCount',(select count(*) from month_events),
    'undatedCount',(select count(*) from filtered where starts_at is null),
    'countries',coalesce((select jsonb_agg(v.event_country order by v.event_country) from (select distinct event_country from public.course_events where status='published' and type='sector_event' and (coalesce(ends_at,starts_at) is null or coalesce(ends_at,starts_at) > now()) and event_country is not null) v),'[]'::jsonb),
    'cities',coalesce((select jsonb_agg(v.event_city order by v.event_city) from (select distinct event_city from public.course_events where status='published' and type='sector_event' and (coalesce(ends_at,starts_at) is null or coalesce(ends_at,starts_at) > now()) and event_city is not null and (filter_country is null or event_country=any(filter_country)) order by event_city limit 200) v),'[]'::jsonb),
    'languages',coalesce((select jsonb_agg(v.event_language order by v.event_language) from (select distinct event_language from public.course_events where status='published' and type='sector_event' and (coalesce(ends_at,starts_at) is null or coalesce(ends_at,starts_at) > now()) and event_language is not null) v),'[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke all on function public.events_local_page(text,text[],text[],text[],text[],text,text,date,date,date,boolean,integer,text,boolean) from public;
grant execute on function public.events_local_page(text,text[],text[],text[],text[],text,text,date,date,date,boolean,integer,text,boolean) to anon,authenticated;

create or replace function public.academy_local_page(filters jsonb default '{}'::jsonb,page_number integer default 1,viewer_zone text default 'UTC',catalog boolean default true) returns jsonb
language plpgsql stable security invoker set search_path=public,pg_temp as $$
declare k text; v jsonb; result jsonb; date_from date; date_to date;
 types text[]; levels text[]; languages text[]; roles text[];
begin
 if filters is null or jsonb_typeof(filters)<>'object' or page_number is null or page_number not between 1 and 10000 then raise exception 'Invalid Academy selection' using errcode='22023'; end if;
 types:=public.academy_selected_options(filters,'type',array['online_course','webinar','in_person_course','workshop']);
 levels:=public.academy_selected_options(filters,'level',array['basic','intermediate','advanced']);
 languages:=public.academy_selected_options(filters,'language',array['en','es','fr','de','it','pt']);
 roles:=public.academy_selected_options(filters,'role',array['welder','welding_specialist','welding_instructor','welding_inspector','welding_technician','welding_engineer','service_technician','human_resources','sales_person','others']);
 for k,v in select * from jsonb_each(filters - array['type','level','role','language']) loop
  if k not in ('query','type','level','language','role','dateFrom','dateTo','location','provider','process','topic') or jsonb_typeof(v)<>'string' or char_length(v#>>'{}') not between 1 and 120 then raise exception 'Invalid Academy filter' using errcode='22023'; end if;
 end loop;
 if exists(select 1 from jsonb_each_text(filters) where key in ('dateFrom','dateTo') and (value !~ '^\d{4}-\d{2}-\d{2}$' or value<'1900-01-01' or value>'2100-12-31')) then raise exception 'Invalid Academy date' using errcode='22023'; end if;
 date_from:=(filters->>'dateFrom')::date;date_to:=(filters->>'dateTo')::date;
 if date_from>date_to then raise exception 'Invalid Academy date range' using errcode='22023'; end if;
 with eligible as not materialized (
 select e.id,e.starts_at,e.published_at from public.course_events e left join public.training_providers p on p.id=e.training_provider_id
 where e.status='published' and e.type<>'sector_event'
 and (types is null or e.type::text=any(types) or (catalog and 'in_person_course'=any(types) and e.type='workshop'))
 and (levels is null or e.level::text=any(levels))
 and (languages is null or e.course_language=any(languages))
 and (roles is null or e.course_roles && roles)
 and (not filters ? 'query' or (catalog and e.title ilike public.academy_like_pattern(filters->>'query')) or (not catalog and (public.academy_search_text(e.title,e.description,e.location,e.duration_text,e.price_text) ilike public.academy_like_pattern(filters->>'query') or p.name ilike public.academy_like_pattern(filters->>'query'))))
 and (not filters ? 'provider' or p.name ilike public.academy_like_pattern(filters->>'provider'))
 and (not filters ? 'location' or e.location ilike public.academy_like_pattern(filters->>'location'))
 and (not filters ? 'topic' or e.topics @> array[filters->>'topic'])
 and (not filters ? 'process' or e.welding_processes @> array[filters->>'process'])
 -- Viewer-local inclusive days; an end at midnight is exclusive. Undated courses only match without dates.
 and (date_from is null or (e.starts_at is not null and greatest(e.starts_at,coalesce(e.ends_at,e.starts_at)-interval '1 microsecond') >= (date_from::timestamp at time zone viewer_zone)))
 and (date_to is null or e.starts_at < ((date_to+1)::timestamp at time zone viewer_zone))
 ), page_rows as (select * from eligible order by starts_at asc nulls last,published_at desc nulls last,id offset (page_number-1)*12 limit 12), page_items as (
 select e.id,e.type,e.level,e.title,e.description,e.topics,e.welding_processes,e.location,e.online_url,e.external_registration_url,e.starts_at,e.ends_at,e.duration_text,e.capacity,e.price_text,e.published_at,e.created_at,
 case when p.id is null then null else jsonb_build_object('id',p.id,'name',p.name,'location',p.location,'logo_url',p.logo_url) end as provider
 from public.course_events e join page_rows s on s.id=e.id left join public.training_providers p on p.id=e.training_provider_id)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by p.starts_at asc nulls last,p.published_at desc nulls last,p.id) from page_items p),'[]'::jsonb),'totalCount',(select count(*) from eligible),'page',page_number) into result;
 return result;
end $$;
revoke all on function public.academy_local_page(jsonb,integer,text,boolean) from public;
grant execute on function public.academy_local_page(jsonb,integer,text,boolean) to anon,authenticated;
commit;
