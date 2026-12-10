begin;

-- Keep scalar filters compatible with older clients. Validate each selected
-- option before applying OR within a group and AND between groups.
create function public.academy_selected_options(filters jsonb, key text, allowed text[])
returns text[] language plpgsql immutable security invoker set search_path=public,pg_temp as $$
declare raw jsonb := filters->key;
begin
  if raw is null then return null; end if;
  if jsonb_typeof(raw)='string' then raw:=jsonb_build_array(raw); end if;
  if jsonb_typeof(raw)<>'array' then raise exception 'Invalid Academy option' using errcode='22023'; end if;
  if jsonb_array_length(raw) not between 1 and cardinality(allowed)
     or exists(select 1 from jsonb_array_elements(raw) opt where jsonb_typeof(opt)<>'string' or not ((opt#>>'{}')=any(allowed))) then
    raise exception 'Invalid Academy option' using errcode='22023';
  end if;
  return array(select distinct jsonb_array_elements_text(raw));
end $$;
revoke all on function public.academy_selected_options(jsonb,text,text[]) from public;
grant execute on function public.academy_selected_options(jsonb,text,text[]) to anon,authenticated;

create or replace function public.academy_discovery_page(filters jsonb default '{}'::jsonb,page_number integer default 1) returns jsonb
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
 and (types is null or e.type::text=any(types))
 and (levels is null or e.level::text=any(levels))
 and (languages is null or e.course_language=any(languages))
 and (roles is null or e.course_roles && roles)
 and (not filters ? 'query' or public.academy_search_text(e.title,e.description,e.location,e.duration_text,e.price_text) ilike public.academy_like_pattern(filters->>'query') or p.name ilike public.academy_like_pattern(filters->>'query'))
 and (not filters ? 'provider' or p.name ilike public.academy_like_pattern(filters->>'provider'))
 and (not filters ? 'location' or e.location ilike public.academy_like_pattern(filters->>'location'))
 and (not filters ? 'topic' or e.topics @> array[filters->>'topic'])
 and (not filters ? 'process' or e.welding_processes @> array[filters->>'process'])
 -- UTC inclusive days; an end at midnight is exclusive. Undated courses only match without dates.
 and (date_from is null or (e.starts_at is not null and greatest(e.starts_at,coalesce(e.ends_at,e.starts_at)-interval '1 microsecond') >= (date_from::timestamp at time zone 'UTC')))
 and (date_to is null or e.starts_at < ((date_to+1)::timestamp at time zone 'UTC'))
 ), page_rows as (select * from eligible order by starts_at asc nulls last,published_at desc nulls last,id offset (page_number-1)*12 limit 12), page_items as (
 select e.id,e.type,e.level,e.title,e.description,e.topics,e.welding_processes,e.location,e.online_url,e.external_registration_url,e.starts_at,e.ends_at,e.duration_text,e.capacity,e.price_text,e.published_at,e.created_at,
 case when p.id is null then null else jsonb_build_object('id',p.id,'name',p.name,'location',p.location,'logo_url',p.logo_url) end as provider
 from public.course_events e join page_rows s on s.id=e.id left join public.training_providers p on p.id=e.training_provider_id)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by p.starts_at asc nulls last,p.published_at desc nulls last,p.id) from page_items p),'[]'::jsonb),'totalCount',(select count(*) from eligible),'page',page_number) into result;
 return result;
end $$;

create or replace function public.academy_discovery_v23_page(filters jsonb default '{}'::jsonb,page_number integer default 1) returns jsonb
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
 and (types is null or e.type::text=any(types) or ('in_person_course'=any(types) and e.type='workshop'))
 and (levels is null or e.level::text=any(levels))
 and (languages is null or e.course_language=any(languages))
 and (roles is null or e.course_roles && roles)
 and (not filters ? 'query' or e.title ilike public.academy_like_pattern(filters->>'query'))
 and (not filters ? 'provider' or p.name ilike public.academy_like_pattern(filters->>'provider'))
 and (not filters ? 'location' or e.location ilike public.academy_like_pattern(filters->>'location'))
 and (not filters ? 'topic' or e.topics @> array[filters->>'topic'])
 and (not filters ? 'process' or e.welding_processes @> array[filters->>'process'])
 -- UTC inclusive days; an end at midnight is exclusive. Undated courses only match without dates.
 and (date_from is null or (e.starts_at is not null and greatest(e.starts_at,coalesce(e.ends_at,e.starts_at)-interval '1 microsecond') >= (date_from::timestamp at time zone 'UTC')))
 and (date_to is null or e.starts_at < ((date_to+1)::timestamp at time zone 'UTC'))
 ), page_rows as (select * from eligible order by starts_at asc nulls last,published_at desc nulls last,id offset (page_number-1)*12 limit 12), page_items as (
 select e.id,e.type,e.level,e.title,e.description,e.topics,e.welding_processes,e.location,e.online_url,e.external_registration_url,e.starts_at,e.ends_at,e.duration_text,e.capacity,e.price_text,e.published_at,e.created_at,
 case when p.id is null then null else jsonb_build_object('id',p.id,'name',p.name,'location',p.location,'logo_url',p.logo_url) end as provider
 from public.course_events e join page_rows s on s.id=e.id left join public.training_providers p on p.id=e.training_provider_id)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by p.starts_at asc nulls last,p.published_at desc nulls last,p.id) from page_items p),'[]'::jsonb),'totalCount',(select count(*) from eligible),'page',page_number) into result;
 return result;
end $$;

commit;
