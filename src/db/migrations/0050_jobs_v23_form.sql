-- Editable prototype presentation fields. Existing ownership and RLS remain in force.
alter type public.contract_type add value if not exists 'internship';
begin;
alter table public.jobs
 add column display_company_name text check (display_company_name is null or length(btrim(display_company_name)) between 1 and 200),
 add column salary_text text check (salary_text is null or length(btrim(salary_text)) between 1 and 160),
 add column skill_requirements jsonb not null default '[]'::jsonb check (public.valid_professional_skill_declarations(skill_requirements)),
 add column job_products text[] not null default '{}' check (cardinality(job_products)<=5 and job_products<@array['Welding Consumables','Welding Equipment','Cutting','Heating','Safety']::text[]);
alter table public.jobs drop constraint jobs_title_length, drop constraint jobs_description_length;
alter table public.jobs add constraint jobs_title_length check (char_length(title) between 1 and 180), add constraint jobs_description_length check (char_length(description)<=10000 and (status<>'published' or char_length(btrim(description))>=1));
create or replace function public.jobs_discovery_salary_page(filters jsonb default '{}'::jsonb,page_number integer default 1) returns jsonb
language plpgsql stable security invoker set search_path=public as $$
declare k text; filter_value jsonb; page integer:=greatest(1,least(coalesce(page_number,1),10000)); result jsonb;
begin
 if jsonb_typeof(filters)<>'object' then raise exception 'Invalid job filters'; end if;
 for k,filter_value in select * from jsonb_each(filters) loop
  if k in ('areas','locations','contractTypes','workModes','processes','materials','roles','welderTypes','positions','inspectionMethods') then
   if jsonb_typeof(filter_value)<>'array' or jsonb_array_length(filter_value)>24 then raise exception 'Invalid job filter list'; end if;
   if exists(select 1 from jsonb_array_elements(filter_value)x where jsonb_typeof(x)<>'string' or length(x#>>'{}')>120) then raise exception 'Invalid job filter value'; end if;
  elsif k='salaryBands' then
   if jsonb_typeof(filter_value)<>'array' then raise exception 'Invalid salary filter list'; end if;
   if jsonb_array_length(filter_value)>5 or exists(select 1 from jsonb_array_elements(filter_value)x where jsonb_typeof(x)<>'string' or x#>>'{}' not in ('under25','25to35','35to50','50to70','70plus')) then raise exception 'Invalid salary filter'; end if;
  elsif k='salaryBand' then
   if jsonb_typeof(filter_value)<>'string' or filter_value#>>'{}' not in ('under25','25to35','35to50','50to70','70plus') then raise exception 'Invalid salary filter'; end if;
  elsif k in ('query','company','experienceLevel','travelRequired') then
   if jsonb_typeof(filter_value)<>'string' or length(filter_value#>>'{}')>120 then raise exception 'Invalid job filter'; end if;
  else raise exception 'Unsupported job filter'; end if;
 end loop;
 with salary_bands as (select jsonb_array_elements_text(coalesce(filters->'salaryBands', case when filters ? 'salaryBand' then jsonb_build_array(filters->>'salaryBand') else '[]'::jsonb end)) as band), eligible as (
 select j.id,j.published_at,j.created_at from public.jobs j left join public.companies c on c.id=j.company_id
 where j.status='published'
 and (coalesce(filters->>'query','')='' or public.jobs_discovery_text(j.title,j.description,j.area,j.location,j.experience_level,j.skills,j.tools,j.welding_processes,j.materials,j.required_certifications) ilike public.jobs_like_pattern(filters->>'query') or coalesce(j.display_company_name,c.name) ilike public.jobs_like_pattern(filters->>'query') or public.jobs_technical_text(j.professional_roles,j.welder_types,j.welding_positions,j.inspection_methods) ilike public.jobs_like_pattern(filters->>'query'))
 and (coalesce(filters->>'company','')='' or coalesce(j.display_company_name,c.name) ilike public.jobs_like_pattern(filters->>'company'))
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
 and (not exists(select 1 from salary_bands) or (
   j.salary_visible and j.salary_period='year' and upper(j.salary_currency)='EUR' and (j.salary_min is not null or j.salary_max is not null)
   and exists (select 1 from salary_bands where (j.salary_max is null or j.salary_max>=case band when 'under25' then 0 when '25to35' then 25000 when '35to50' then 35000 when '50to70' then 50000 else 70000 end)
   and (band='70plus' or coalesce(j.salary_min,0)<case band when 'under25' then 25000 when '25to35' then 35000 when '35to50' then 50000 when '50to70' then 70000 else 2147483647 end)
  )
 ))
 ), page_rows as(select * from eligible order by published_at desc nulls last,created_at desc,id offset (page-1)*20 limit 20), page_items as ( select j.display_company_name,case when j.salary_visible then j.salary_text else null end as salary_text,j.skill_requirements,j.job_products,j.salary_period,j.professional_roles,j.welder_types,j.welding_positions,j.inspection_methods,j.id,j.company_id,j.title,j.description,j.responsibilities,j.requirements,j.location,j.work_mode,j.contract_type,case when j.salary_visible then j.salary_min else null end as salary_min,case when j.salary_visible then j.salary_max else null end as salary_max,j.salary_currency,j.salary_visible,j.area,j.skills,j.tools,j.external_apply_url,j.application_mode,j.application_deadline,j.welding_processes,j.materials,j.required_certifications,j.experience_level,j.travel_required,j.benefits,j.published_at,j.created_at,case when c.id is null then null else jsonb_build_object('id',c.id,'name',c.name,'sector',c.sector,'location',c.location,'logo_url',c.logo_url) end as company from public.jobs j join page_rows selected on selected.id=j.id left join public.companies c on c.id=j.company_id)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(p) order by p.published_at desc nulls last,p.created_at desc,p.id)from page_items p),'[]'::jsonb),'totalCount',(select count(*)from eligible),'page',page,'locations',(select coalesce(jsonb_agg(location),'[]'::jsonb) from (select distinct x as location from public.jobs j left join public.companies c on c.id=j.company_id cross join lateral unnest(array[j.location,c.location])x where j.status='published' and nullif(btrim(x),'') is not null order by x limit 200)places)) into result;
 return result;
end $$;
revoke all on function public.jobs_discovery_salary_page(jsonb,integer) from public;
grant execute on function public.jobs_discovery_salary_page(jsonb,integer) to anon,authenticated;

commit;
