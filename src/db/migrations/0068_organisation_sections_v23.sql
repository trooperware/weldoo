begin;
alter table public.training_providers add column sector text check (sector is null or char_length(sector)<=160);
create function public.save_organisation_section_v23(section text, payload jsonb)
returns void language plpgsql security invoker set search_path=public as $$
declare owner_id uuid:=auth.uid(); role_type text; target_table text; types text[]; entity_count integer;
begin
 select profile_type::text into role_type from profiles where id=owner_id and status='active';
 if owner_id is null or role_type is null or role_type not in ('company','training_provider') then
  raise exception 'Active organisation owner required' using errcode='42501';
 end if;
 if section is null or section not in ('header','about') or jsonb_typeof(payload) is distinct from 'object' then raise exception 'Invalid organisation section'; end if;
 if exists(select 1 from jsonb_object_keys(payload) k where k <> all(case when section='header' then array['name','sector','location','website','description','businessTypes'] else array['name','sector','location','website','description'] end))
 or not (payload ?& array['name','sector','location','website','description'])
 or exists(select 1 from unnest(array['name','sector','location','website','description']) k where jsonb_typeof(payload->k) is distinct from 'string')
 or char_length(btrim(payload->>'name')) not between 2 and 160
 or char_length(payload->>'sector')>160 or char_length(payload->>'location')>160
 or char_length(payload->>'website')>2048 or char_length(payload->>'description')>4000
 or (payload->>'website'<>'' and payload->>'website' !~* '^https?://[^/@[:space:]]+([/?#][^[:space:]]*)?$')
 then raise exception 'Invalid organisation fields'; end if;
 if section='header' then
  if jsonb_typeof(payload->'businessTypes') is distinct from 'array' then raise exception 'Invalid business types'; end if;
  if exists(select 1 from jsonb_array_elements(payload->'businessTypes') e where jsonb_typeof(e) is distinct from 'string') then raise exception 'Invalid business types'; end if;
  types:=array(select jsonb_array_elements_text(payload->'businessTypes'));
  if cardinality(types)>3 or not types <@ array['manufacturer_producer','distributor_wholesaler','service_provider']::text[] or cardinality(types)<>(select count(distinct t) from unnest(types) t) then raise exception 'Invalid business types'; end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
 target_table:=case when role_type='company' then 'companies' else 'training_providers' end;
 execute format('select count(*) from public.%I where owner_profile_id=$1',target_table) into entity_count using owner_id;
 if entity_count<>1 then raise exception 'Exactly one owned organisation required' using errcode='21000'; end if;
 execute format('select 1 from public.%I where owner_profile_id=$1 for update',target_table) using owner_id;
 if (role_type='company' and not exists(select 1 from companies where owner_profile_id=owner_id)) or (role_type='training_provider' and not exists(select 1 from training_providers where owner_profile_id=owner_id)) then raise exception 'Organisation details missing'; end if;
 execute format('update public.%I set name=btrim($1->>''name''),sector=nullif(btrim($1->>''sector''),''''),location=nullif(btrim($1->>''location''),''''),website_url=nullif(btrim($1->>''website''),''''),description=nullif($1->>''description'','''') where owner_profile_id=$2',target_table) using payload,owner_id;
 update profiles set display_name=btrim(payload->>'name'),headline=nullif(btrim(payload->>'sector'),''),location=nullif(btrim(payload->>'location'),''),bio=nullif(payload->>'description',''),website_url=nullif(btrim(payload->>'website'),'') where id=owner_id;
 if section='header' then execute format('update public.%I set business_types=$1 where owner_profile_id=$2',target_table) using types,owner_id; end if;
end;$$;
revoke all on function public.save_organisation_section_v23(text,jsonb) from public,anon;
grant execute on function public.save_organisation_section_v23(text,jsonb) to authenticated;
commit;
