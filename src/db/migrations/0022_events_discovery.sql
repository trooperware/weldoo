-- Optional, explicitly supplied event metadata. No inference/backfill from location.
alter table public.course_events
  add column event_country text,
  add column event_city text,
  add column event_language text,
  add constraint course_events_country_code check (event_country is null or event_country = any(array['AD','AE','AF','AG','AI','AL','AM','AO','AQ','AR','AS','AT','AU','AW','AX','AZ','BA','BB','BD','BE','BF','BG','BH','BI','BJ','BL','BM','BN','BO','BQ','BR','BS','BT','BV','BW','BY','BZ','CA','CC','CD','CF','CG','CH','CI','CK','CL','CM','CN','CO','CR','CU','CV','CW','CX','CY','CZ','DE','DJ','DK','DM','DO','DZ','EC','EE','EG','EH','ER','ES','ET','FI','FJ','FK','FM','FO','FR','GA','GB','GD','GE','GF','GG','GH','GI','GL','GM','GN','GP','GQ','GR','GS','GT','GU','GW','GY','HK','HM','HN','HR','HT','HU','ID','IE','IL','IM','IN','IO','IQ','IR','IS','IT','JE','JM','JO','JP','KE','KG','KH','KI','KM','KN','KP','KR','KW','KY','KZ','LA','LB','LC','LI','LK','LR','LS','LT','LU','LV','LY','MA','MC','MD','ME','MF','MG','MH','MK','ML','MM','MN','MO','MP','MQ','MR','MS','MT','MU','MV','MW','MX','MY','MZ','NA','NC','NE','NF','NG','NI','NL','NO','NP','NR','NU','NZ','OM','PA','PE','PF','PG','PH','PK','PL','PM','PN','PR','PS','PT','PW','PY','QA','RE','RO','RS','RU','RW','SA','SB','SC','SD','SE','SG','SH','SI','SJ','SK','SL','SM','SN','SO','SR','SS','ST','SV','SX','SY','SZ','TC','TD','TF','TG','TH','TJ','TK','TL','TM','TN','TO','TR','TT','TV','TW','TZ','UA','UG','UM','US','UY','UZ','VA','VC','VE','VG','VI','VN','VU','WF','WS','YE','YT','ZA','ZM','ZW'])),
  add constraint course_events_city_length check (event_city is null or (event_city = btrim(event_city) and char_length(event_city) between 1 and 120)),
  add constraint course_events_language_code check (event_language is null or event_language = any(array['en','es','fr','de','it','pt','nl','ca','pl','ar','zh','ja','ko','tr','uk','sv','da','no','fi','cs','ro','hu','el','he','hi','id','vi','th','ru','bg','sk','sl','hr','sr','et','lv','lt']));

create index course_events_discovery_order_idx on public.course_events(starts_at asc nulls last, published_at desc nulls last, id) where status='published' and type='sector_event';
create index course_events_discovery_country_idx on public.course_events(event_country) where status='published' and type='sector_event';
create index course_events_discovery_city_idx on public.course_events(lower(event_city)) where status='published' and type='sector_event';
create index course_events_discovery_language_idx on public.course_events(event_language) where status='published' and type='sector_event';
create index course_events_discovery_search_idx on public.course_events using gin ((title || ' ' || description || ' ' || coalesce(location,'')) gin_trgm_ops) where status='published' and type='sector_event';

-- SECURITY INVOKER: the existing table policies apply to every read, including facets.
-- Only published sector events enter discovery, even for their owner/admin.
create function public.events_discovery_page(
  filter_query text default null, filter_mode text default null,
  filter_country text default null, filter_city text default null, filter_language text default null,
  filter_location text default null, filter_topic text default null,
  date_from date default null, date_to date default null,
  calendar_month date default current_date, calendar_view boolean default false,
  page_number integer default 1
) returns jsonb language plpgsql stable security invoker set search_path = public, pg_temp as $$
declare result jsonb;
begin
  if page_number is null or page_number not between 1 and 10000 or (filter_mode is not null and filter_mode not in ('virtual','in_person'))
    or (date_from is not null and date_to is not null and date_from > date_to)
    or char_length(coalesce(filter_query,'')) > 120 or char_length(coalesce(filter_city,'')) > 120
    or char_length(coalesce(filter_location,'')) > 180 or char_length(coalesce(filter_topic,'')) > 100
    or (filter_country is not null and filter_country !~ '^[A-Z]{2}$')
    or (filter_language is not null and filter_language !~ '^[a-z]{2}$')
    or calendar_month is null or calendar_month < date '1900-01-01' or calendar_month >= date '2101-01-01'
    or (date_from is not null and date_from not between date '1900-01-01' and date '2100-12-31')
    or (date_to is not null and date_to not between date '1900-01-01' and date '2100-12-31')
  then raise exception 'Invalid event discovery selection' using errcode='22023'; end if;
  with filtered as not materialized (
    select e.*, greatest(e.starts_at,coalesce(e.ends_at,e.starts_at)-interval '1 microsecond') as last_instant
    from public.course_events e
    where e.status='published' and e.type='sector_event'
      and (filter_mode is null or (filter_mode='virtual' and (nullif(btrim(e.online_url),'') is not null or e.location='Online'))
        or (filter_mode='in_person' and nullif(btrim(e.online_url),'') is null and e.location is distinct from 'Online'))
      and (filter_query is null or (e.title || ' ' || e.description || ' ' || coalesce(e.location,'')) ilike '%' || replace(replace(replace(filter_query,'\','\\'),'%','\%'),'_','\_') || '%')
      and (filter_country is null or e.event_country=filter_country)
      and (filter_city is null or lower(e.event_city)=lower(filter_city))
      and (filter_language is null or e.event_language=filter_language)
      and (filter_location is null or e.location ilike '%' || replace(replace(replace(filter_location,'\','\\'),'%','\%'),'_','\_') || '%')
      and (filter_topic is null or e.topics @> array[filter_topic])
      and (date_from is null or (e.starts_at is not null and greatest(e.starts_at,coalesce(e.ends_at,e.starts_at)-interval '1 microsecond') >= (date_from::timestamp at time zone 'UTC')))
      and (date_to is null or e.starts_at < ((date_to+1)::timestamp at time zone 'UTC'))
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
    select e.id,e.title,e.starts_at,e.last_instant from filtered e cross join month_bounds b
    where calendar_view and greatest(b.first_day::timestamp at time zone 'UTC',coalesce(date_from::timestamp at time zone 'UTC','-infinity'::timestamptz)) < least(b.next_month::timestamp at time zone 'UTC',coalesce((date_to+1)::timestamp at time zone 'UTC','infinity'::timestamptz)) and e.starts_at < least(b.next_month::timestamp at time zone 'UTC',coalesce((date_to+1)::timestamp at time zone 'UTC','infinity'::timestamptz)) and e.last_instant >= greatest(b.first_day::timestamp at time zone 'UTC',coalesce(date_from::timestamp at time zone 'UTC','-infinity'::timestamptz))
  ), calendar_rows as (
    select d.day::date as day,e.id,e.title,row_number() over(partition by d.day order by e.starts_at,e.id) as position
    from month_bounds b cross join lateral generate_series(b.first_day::timestamp,(b.next_month-1)::timestamp,interval '1 day') d(day)
    join month_events e on e.starts_at < ((d.day+interval '1 day') at time zone 'UTC') and e.last_instant >= (d.day at time zone 'UTC')
    where d.day::date >= coalesce(date_from,b.first_day) and d.day::date <= coalesce(date_to,b.next_month-1)
  ), day_groups as (
    select day,count(*) as count,jsonb_agg(jsonb_build_object('id',id,'title',title) order by position) filter(where position<=3) as events from calendar_rows group by day order by day
  )
  select jsonb_build_object(
    'items',coalesce((select jsonb_agg(to_jsonb(p)) from page_rows p),'[]'::jsonb),
    'totalCount',(select count(*) from filtered),'page',page_number,
    'days',coalesce((select jsonb_agg(to_jsonb(d)) from day_groups d),'[]'::jsonb),
    'monthCount',(select count(*) from month_events),
    'undatedCount',(select count(*) from filtered where starts_at is null),
    'countries',coalesce((select jsonb_agg(v.event_country order by v.event_country) from (select distinct event_country from public.course_events where status='published' and type='sector_event' and event_country is not null) v),'[]'::jsonb),
    'cities',coalesce((select jsonb_agg(v.event_city order by v.event_city) from (select distinct event_city from public.course_events where status='published' and type='sector_event' and event_city is not null and (filter_country is null or event_country=filter_country) order by event_city limit 200) v),'[]'::jsonb),
    'languages',coalesce((select jsonb_agg(v.event_language order by v.event_language) from (select distinct event_language from public.course_events where status='published' and type='sector_event' and event_language is not null) v),'[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke all on function public.events_discovery_page(text,text,text,text,text,text,text,date,date,date,boolean,integer) from public;
grant execute on function public.events_discovery_page(text,text,text,text,text,text,text,date,date,date,boolean,integer) to anon,authenticated;
