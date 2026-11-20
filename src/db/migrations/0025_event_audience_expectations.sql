-- Optional event content; existing event RLS and management permissions remain unchanged.
-- Independent of optional discovery (0022) and covers (0024).
create function public.valid_event_expectations(items text[]) returns boolean
language sql immutable set search_path=public,pg_temp as $$
  select cardinality(items)<=12
    and (cardinality(items)=0 or (array_ndims(items)=1 and array_lower(items,1)=1))
    and not exists(select 1 from unnest(items) x where x is null or char_length(x) not between 1 and 300 or x<>btrim(x) or x ~ '^[[:space:]]*$')
    and cardinality(items)=(select count(distinct x) from unnest(items) x);
$$;
create function public.unique_event_roles(items text[]) returns boolean
language sql immutable set search_path=public,pg_temp as $$
  select cardinality(items)=(select count(distinct x) from unnest(items) x);
$$;
alter table public.course_events
  add column audience_roles text[] not null default '{}',
  add column expectations text[] not null default '{}',
  add constraint course_events_audience_roles_check check (
    cardinality(audience_roles)<=10
    and (cardinality(audience_roles)=0 or (array_ndims(audience_roles)=1 and array_lower(audience_roles,1)=1))
    and array_position(audience_roles,null) is null
    and audience_roles <@ array['welder','welding_specialist','welding_instructor','welding_inspector','welding_technician','welding_engineer','service_technician','human_resources','sales_person','others']::text[]
    and public.unique_event_roles(audience_roles)
  ),
  add constraint course_events_expectations_check check (public.valid_event_expectations(expectations)),
  add constraint course_events_content_type_check check (type='sector_event' or (cardinality(audience_roles)=0 and cardinality(expectations)=0));
