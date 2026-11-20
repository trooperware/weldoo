begin;
alter table public.professional_profiles
 add column company_name text not null default '' check(char_length(company_name)<=160),
 add column products text[] not null default '{}' check(products <@ array['Welding Consumables','Welding Equipment','Cutting','Heating','Safety']::text[] and cardinality(products)<=5 and array_position(products,null) is null);
create function public.save_profile_section_v23(section text, payload jsonb)
returns void language plpgsql security invoker set search_path=public as $$
declare owner_id uuid:=auth.uid(); entries jsonb; grp text;
begin
 if owner_id is null or not exists(select 1 from profiles where id=owner_id and profile_type='professional' and status='active') then raise exception 'Professional owner required' using errcode='42501'; end if;
 perform 1 from professional_profiles where profile_id=owner_id for update;
 if not found then raise exception 'Professional details missing'; end if;
 if section='header' then
  update profiles set display_name=payload->>'displayName',headline=payload->>'headline',location=payload->>'location',bio=payload->>'bio' where id=owner_id;
  update professional_profiles set company_name=payload->>'company' where profile_id=owner_id;
 elsif section='roles' then
  update professional_profiles set professional_roles=array(select jsonb_array_elements_text(payload->'roles')) where profile_id=owner_id;
 elsif section='products' then
  update professional_profiles set products=array(select jsonb_array_elements_text(payload->'products')) where profile_id=owner_id;
 elsif section='skills' then
  grp:=payload->>'group'; entries:=payload->'entries';
  if grp is null or entries is null or grp not in ('welder_type','welding_position','material','inspection_method','welding_process') or not valid_professional_skill_declarations(entries) or exists(select 1 from jsonb_array_elements(entries) e where e->>'group'<>grp) then raise exception 'Invalid skill group'; end if;
  update professional_profiles set skill_declarations=(select coalesce(jsonb_agg(e),'[]') from jsonb_array_elements(skill_declarations) e where e->>'group'<>grp)||entries,
   materials=case when grp='material' then array(select e->>'value' from jsonb_array_elements(entries) e where (e->>'skill')::boolean) else materials end,
   positions=case when grp='welding_position' then array(select e->>'value' from jsonb_array_elements(entries) e where (e->>'skill')::boolean) else positions end,
   welding_processes=case when grp='welding_process' then array(select e->>'value' from jsonb_array_elements(entries) e where (e->>'skill')::boolean) else welding_processes end
  where profile_id=owner_id;
 else raise exception 'Unknown section'; end if;
end;$$;
revoke all on function public.save_profile_section_v23(text,jsonb) from public,anon;
grant execute on function public.save_profile_section_v23(text,jsonb) to authenticated;
commit;
