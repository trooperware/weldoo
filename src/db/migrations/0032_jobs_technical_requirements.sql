-- Explicit employer requirements, not member qualifications. Requires 0009 and 0029.
create function public.jobs_technical_list_valid(values_ text[]) returns boolean language sql immutable parallel safe set search_path=public as $$
 select values_ is not null and cardinality(values_)<=24 and not exists(select 1 from unnest(values_)x where x is null or length(btrim(x))=0 or length(x)>120 or x ~ '[[:cntrl:]]')
$$;
alter table public.jobs add column professional_roles text[] not null default '{}', add column welder_types text[] not null default '{}', add column welding_positions text[] not null default '{}', add column inspection_methods text[] not null default '{}';
alter table public.jobs add constraint jobs_roles_valid check(cardinality(professional_roles)<=10 and professional_roles <@ array['welder','welding_specialist','welding_instructor','welding_inspector','welding_technician','welding_engineer','service_technician','human_resources','sales_person','others']::text[] and array_position(professional_roles,null) is null), add constraint jobs_welder_types_valid check(public.jobs_technical_list_valid(welder_types)), add constraint jobs_positions_valid check(public.jobs_technical_list_valid(welding_positions)), add constraint jobs_inspection_valid check(public.jobs_technical_list_valid(inspection_methods));
create index jobs_professional_roles_published_idx on public.jobs using gin(professional_roles) where status='published';
create index jobs_welder_types_published_idx on public.jobs using gin(welder_types) where status='published';
create index jobs_welding_positions_published_idx on public.jobs using gin(welding_positions) where status='published';
create index jobs_inspection_methods_published_idx on public.jobs using gin(inspection_methods) where status='published';
create function public.jobs_technical_text(roles_ text[],types_ text[],positions_ text[],inspection_ text[]) returns text language sql immutable parallel safe set search_path=public as $$ select replace(coalesce(array_to_string(roles_,' '),''),'_',' ')||' '||coalesce(array_to_string(types_,' '),'')||' '||coalesce(array_to_string(positions_,' '),'')||' '||coalesce(array_to_string(inspection_,' '),'') $$;
create index jobs_technical_text_published_idx on public.jobs using gin(public.jobs_technical_text(professional_roles,welder_types,welding_positions,inspection_methods) gin_trgm_ops) where status='published';
create function public.jobs_discovery_technical_page(filters jsonb default '{}'::jsonb,page_number integer default 1) returns jsonb
language plpgsql stable security invoker set search_path=public as $$
declare k text; filter_value jsonb; page integer:=greatest(1,least(coalesce(page_number,1),10000)); result jsonb;
begin
 if jsonb_typeof(filters)<>'object' then raise exception 'Invalid job filters'; end if;
 for k,filter_value in select * from jsonb_each(filters) loop
  if k in ('areas','locations','contractTypes','workModes','processes','materials','roles','welderTypes','positions','inspectionMethods') then
   if jsonb_typeof(filter_value)<>'array' or jsonb_array_length(filter_value)>24 then raise exception 'Invalid job filter list'; end if;
   if exists(select 1 from jsonb_array_elements(filter_value)x where jsonb_typeof(x)<>'string' or length(x#>>'{}')>120) then raise exception 'Invalid job filter value'; end if;
  elsif k in ('query','company','experienceLevel','travelRequired') then
   if jsonb_typeof(filter_value)<>'string' or length(filter_value#>>'{}')>120 then raise exception 'Invalid job filter'; end if;
  else raise exception 'Unsupported job filter'; end if;
 end loop;
 with eligible as (
 select j.id,j.published_at,j.created_at from public.jobs j left join public.companies c on c.id=j.company_id
 where j.status='published'
 and (coalesce(filters->>'query','')='' or public.jobs_discovery_text(j.title,j.description,j.area,j.location,j.experience_level,j.skills,j.tools,j.welding_processes,j.materials,j.required_certifications) ilike public.jobs_like_pattern(filters->>'query') or c.name ilike public.jobs_like_pattern(filters->>'query') or public.jobs_technical_text(j.professional_roles,j.welder_types,j.welding_positions,j.inspection_methods) ilike public.jobs_like_pattern(filters->>'query'))
 and (coalesce(filters->>'company','')='' or c.name ilike public.jobs_like_pattern(filters->>'company'))
 and (coalesce(filters->>'experienceLevel','')='' or j.experience_level ilike public.jobs_like_pattern(filters->>'experienceLevel'))
 and (coalesce(filters->>'travelRequired','')='' or j.travel_required::text=filters->>'travelRequired')
 and (coalesce(jsonb_array_length(filters->'workModes'),0)=0 or j.work_mode::text in(select jsonb_array_elements_text(filters->'workModes')))
 and (coalesce(jsonb_array_length(filters->'contractTypes'),0)=0 or j.contract_type::text in(select jsonb_array_elements_text(filters->'contractTypes')))
 and (coalesce(jsonb_array_length(filters->'locations'),0)=0 or exists(select 1 from jsonb_array_elements_text(filters->'locations')x where j.location ilike public.jobs_like_pattern(x) or c.location ilike public.jobs_like_pattern(x)))
 and (coalesce(jsonb_array_length(filters->'areas'),0)=0 or exists(select 1 from jsonb_array_elements_text(filters->'areas')x where public.jobs_discovery_text(j.title,j.description,j.area,j.location,j.experience_level,j.skills,j.tools,j.welding_processes,j.materials,j.required_certifications) ilike public.jobs_like_pattern(x) or c.sector ilike public.jobs_like_pattern(x)))
 and (coalesce(jsonb_array_length(filters->'processes'),0)=0 or exists(select 1 from unnest(j.welding_processes)x join jsonb_array_elements_text(filters->'processes')v on lower(x)=lower(v)))
 and (coalesce(jsonb_array_length(filters->'materials'),0)=0 or exists(select 1 from unnest(j.materials)x join jsonb_array_elements_text(filters->'materials')v on lower(x)=lower(v)))
 and (coalesce(jsonb_array_length(filters->'roles'),0)=0 or j.professional_roles && array(select jsonb_array_elements_text(filters->'roles')))
 and (coalesce(jsonb_array_length(filters->'welderTypes'),0)=0 or j.welder_types && array(select jsonb_array_elements_text(filters->'welderTypes')))
 and (coalesce(jsonb_array_length(filters->'positions'),0)=0 or j.welding_positions && array(select jsonb_array_elements_text(filters->'positions')))
 and (coalesce(jsonb_array_length(filters->'inspectionMethods'),0)=0 or j.inspection_methods && array(select jsonb_array_elements_text(filters->'inspectionMethods')))
 ), page_rows as(select * from eligible order by published_at desc nulls last,created_at desc,id offset (page-1)*20 limit 20), page_items as ( select j.professional_roles,j.welder_types,j.welding_positions,j.inspection_methods,j.id,j.company_id,j.title,j.description,j.responsibilities,j.requirements,j.location,j.work_mode,j.contract_type,j.salary_min,j.salary_max,j.salary_currency,j.salary_visible,j.area,j.skills,j.tools,j.external_apply_url,j.application_mode,j.application_deadline,j.welding_processes,j.materials,j.required_certifications,j.experience_level,j.travel_required,j.benefits,j.published_at,j.created_at,case when c.id is null then null else jsonb_build_object('id',c.id,'name',c.name,'sector',c.sector,'location',c.location,'logo_url',c.logo_url) end as company from public.jobs j join page_rows selected on selected.id=j.id left join public.companies c on c.id=j.company_id)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by p.published_at desc nulls last,p.created_at desc,p.id)from page_items p),'[]'::jsonb),'totalCount',(select count(*)from eligible),'page',page,'locations',(select coalesce(jsonb_agg(location),'[]'::jsonb) from (select distinct x as location from public.jobs j left join public.companies c on c.id=j.company_id cross join lateral unnest(array[j.location,c.location])x where j.status='published' and nullif(btrim(x),'') is not null order by x limit 200)places)) into result;
 return result;
end $$;
revoke all on function public.jobs_discovery_technical_page(jsonb,integer) from public;
grant execute on function public.jobs_discovery_technical_page(jsonb,integer) to anon,authenticated;
