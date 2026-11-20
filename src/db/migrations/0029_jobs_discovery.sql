-- Real filtered totals and stable pagination; existing job ownership/RLS remain.
create function public.jobs_discovery_text(t text,d text,a text,l text,e text,s text[],tools text[],p text[],m text[],c text[]) returns text
language sql immutable parallel safe set search_path=public as $$ select coalesce(t,'')||' '||coalesce(d,'')||' '||coalesce(a,'')||' '||coalesce(l,'')||' '||coalesce(e,'')||' '||coalesce(array_to_string(s,' '),'')||' '||coalesce(array_to_string(tools,' '),'')||' '||coalesce(array_to_string(p,' '),'')||' '||coalesce(array_to_string(m,' '),'')||' '||coalesce(array_to_string(c,' '),'') $$;
create function public.jobs_like_pattern(v text) returns text language sql immutable strict parallel safe set search_path=public as $$ select '%'||replace(replace(replace(v,chr(92),chr(92)||chr(92)),'%',chr(92)||'%'),'_',chr(92)||'_')||'%' $$;
create index jobs_discovery_text_idx on public.jobs using gin (public.jobs_discovery_text(title,description,area,location,experience_level,skills,tools,welding_processes,materials,required_certifications) gin_trgm_ops) where status='published';
create index jobs_published_order_idx on public.jobs(published_at desc nulls last,created_at desc,id) where status='published';
create index companies_discovery_name_idx on public.companies using gin(name gin_trgm_ops);
create function public.jobs_discovery_page(filters jsonb default '{}'::jsonb,page_number integer default 1) returns jsonb
language plpgsql stable security invoker set search_path=public as $$
declare k text; filter_value jsonb; page integer:=greatest(1,least(coalesce(page_number,1),10000)); result jsonb;
begin
 if jsonb_typeof(filters)<>'object' then raise exception 'Invalid job filters'; end if;
 for k,filter_value in select * from jsonb_each(filters) loop
  if k in ('areas','locations','contractTypes','workModes','processes','materials') then
   if jsonb_typeof(filter_value)<>'array' or jsonb_array_length(filter_value)>24 then raise exception 'Invalid job filter list'; end if;
   if exists(select 1 from jsonb_array_elements(filter_value)x where jsonb_typeof(x)<>'string' or length(x#>>'{}')>120) then raise exception 'Invalid job filter value'; end if;
  elsif k in ('query','company','experienceLevel','travelRequired') then
   if jsonb_typeof(filter_value)<>'string' or length(filter_value#>>'{}')>120 then raise exception 'Invalid job filter'; end if;
  else raise exception 'Unsupported job filter'; end if;
 end loop;
 with eligible as (
 select j.id,j.published_at,j.created_at from public.jobs j left join public.companies c on c.id=j.company_id
 where j.status='published'
 and (coalesce(filters->>'query','')='' or public.jobs_discovery_text(j.title,j.description,j.area,j.location,j.experience_level,j.skills,j.tools,j.welding_processes,j.materials,j.required_certifications) ilike public.jobs_like_pattern(filters->>'query') or c.name ilike public.jobs_like_pattern(filters->>'query'))
 and (coalesce(filters->>'company','')='' or c.name ilike public.jobs_like_pattern(filters->>'company'))
 and (coalesce(filters->>'experienceLevel','')='' or j.experience_level ilike public.jobs_like_pattern(filters->>'experienceLevel'))
 and (coalesce(filters->>'travelRequired','')='' or j.travel_required::text=filters->>'travelRequired')
 and (coalesce(jsonb_array_length(filters->'workModes'),0)=0 or j.work_mode::text in(select jsonb_array_elements_text(filters->'workModes')))
 and (coalesce(jsonb_array_length(filters->'contractTypes'),0)=0 or j.contract_type::text in(select jsonb_array_elements_text(filters->'contractTypes')))
 and (coalesce(jsonb_array_length(filters->'locations'),0)=0 or exists(select 1 from jsonb_array_elements_text(filters->'locations')x where j.location ilike public.jobs_like_pattern(x) or c.location ilike public.jobs_like_pattern(x)))
 and (coalesce(jsonb_array_length(filters->'areas'),0)=0 or exists(select 1 from jsonb_array_elements_text(filters->'areas')x where public.jobs_discovery_text(j.title,j.description,j.area,j.location,j.experience_level,j.skills,j.tools,j.welding_processes,j.materials,j.required_certifications) ilike public.jobs_like_pattern(x) or c.sector ilike public.jobs_like_pattern(x)))
 and (coalesce(jsonb_array_length(filters->'processes'),0)=0 or exists(select 1 from unnest(j.welding_processes)x join jsonb_array_elements_text(filters->'processes')v on lower(x)=lower(v)))
 and (coalesce(jsonb_array_length(filters->'materials'),0)=0 or exists(select 1 from unnest(j.materials)x join jsonb_array_elements_text(filters->'materials')v on lower(x)=lower(v)))
 ), page_rows as(select * from eligible order by published_at desc nulls last,created_at desc,id offset (page-1)*20 limit 20), page_items as ( select j.id,j.company_id,j.title,j.description,j.responsibilities,j.requirements,j.location,j.work_mode,j.contract_type,j.salary_min,j.salary_max,j.salary_currency,j.salary_visible,j.area,j.skills,j.tools,j.external_apply_url,j.application_mode,j.application_deadline,j.welding_processes,j.materials,j.required_certifications,j.experience_level,j.travel_required,j.benefits,j.published_at,j.created_at,case when c.id is null then null else jsonb_build_object('id',c.id,'name',c.name,'sector',c.sector,'location',c.location,'logo_url',c.logo_url) end as company from public.jobs j join page_rows selected on selected.id=j.id left join public.companies c on c.id=j.company_id)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by p.published_at desc nulls last,p.created_at desc,p.id)from page_items p),'[]'::jsonb),'totalCount',(select count(*)from eligible),'page',page,'locations',(select coalesce(jsonb_agg(location),'[]'::jsonb) from (select distinct x as location from public.jobs j left join public.companies c on c.id=j.company_id cross join lateral unnest(array[j.location,c.location])x where j.status='published' and nullif(btrim(x),'') is not null order by x limit 200)places)) into result;
 return result;
end $$;
revoke all on function public.jobs_discovery_page(jsonb,integer) from public;
grant execute on function public.jobs_discovery_page(jsonb,integer) to anon,authenticated;
