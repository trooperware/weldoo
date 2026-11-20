-- V21 P02. Additive: no conversion of legacy positions or certifications.
-- Apply before enabling WELDOO_PROFILE_SKILLS_V21_ENABLED=true.
begin;

create function public.valid_professional_skill_declarations(items jsonb)
returns boolean language plpgsql immutable set search_path = public as $$
declare declaration jsonb;
begin
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 120 then return false; end if;
  for declaration in select value from jsonb_array_elements(items) loop
    if jsonb_typeof(declaration) <> 'object'
      or not (declaration ?& array['group','value','skill','certification'])
      or (declaration - array['group','value','skill','certification']) <> '{}'::jsonb
      or jsonb_typeof(declaration->'group') <> 'string'
      or declaration->>'group' not in ('welder_type','welding_position','material','inspection_method','welding_process')
      or jsonb_typeof(declaration->'value') <> 'string'
      or char_length(btrim(declaration->>'value')) not between 1 and 500
      or jsonb_typeof(declaration->'skill') <> 'boolean'
      or jsonb_typeof(declaration->'certification') <> 'boolean'
    then return false; end if;
    if not (declaration->>'skill')::boolean and not (declaration->>'certification')::boolean then return false; end if;
  end loop;
  if exists (select 1 from jsonb_array_elements(items) item group by item->>'group', btrim(item->>'value') having count(*) > 1)
    or exists (select 1 from jsonb_array_elements(items) item group by item->>'group' having count(*) > 24)
  then return false; end if;
  return true;
end;
$$;

alter table public.professional_profiles
  add column professional_roles text[] not null default '{}',
  add column skill_declarations jsonb not null default '[]',
  add constraint professional_roles_catalog check (
    cardinality(professional_roles) <= 10 and array_position(professional_roles, null) is null and
    professional_roles <@ array['welder','welding_specialist','welding_instructor','welding_inspector','welding_technician','welding_engineer','service_technician','human_resources','sales_person','others']::text[]
  ),
  add constraint professional_skill_declarations_valid check (public.valid_professional_skill_declarations(skill_declarations));

create function public.valid_professional_roles(items text[])
returns boolean language sql immutable set search_path = public as $$
  select cardinality(items) = (select count(distinct item) from unnest(items) item);
$$;
alter table public.professional_profiles add constraint professional_roles_unique check (public.valid_professional_roles(professional_roles));

-- Invoker rights retain the existing RLS. auth.uid(), never payload IDs, chooses the owner.
-- Both writes are one transaction; any constraint failure rolls back the base profile too.
create function public.save_professional_profile_v21(base_data jsonb, professional_data jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  owner_id uuid := auth.uid();
  details public.professional_profiles;
  saved public.professional_profiles;
begin
  if owner_id is null or not exists (select 1 from public.profiles where id = owner_id and profile_type = 'professional' and status = 'active') then
    raise exception 'Only the current active professional may edit this profile' using errcode = '42501';
  end if;
  select * into saved from public.professional_profiles where profile_id = owner_id;
  details := jsonb_populate_record(null::public.professional_profiles, professional_data);
  update public.profiles set
    display_name = base_data->>'display_name', headline = base_data->>'headline', bio = base_data->>'bio',
    location = base_data->>'location', website_url = base_data->>'website_url', avatar_url = base_data->>'avatar_url', cover_url = base_data->>'cover_url'
  where id = owner_id;
  if not found then raise exception 'Profile cannot be updated' using errcode = '42501'; end if;
  insert into public.professional_profiles (profile_id, years_experience, availability, welding_processes, materials, positions, certifications, work_preferences, travel_availability, professional_roles, skill_declarations)
  values (owner_id, details.years_experience, details.availability, coalesce(details.welding_processes, '{}'), coalesce(details.materials, '{}'), coalesce(details.positions, '{}'), coalesce(details.certifications, '{}'), coalesce(details.work_preferences, '{}'), coalesce(details.travel_availability, false),
    case when professional_data ? 'professional_roles' then details.professional_roles else coalesce(saved.professional_roles, '{}') end,
    case when professional_data ? 'skill_declarations' then details.skill_declarations else coalesce(saved.skill_declarations, '[]') end)
  on conflict (profile_id) do update set
    years_experience = excluded.years_experience, availability = excluded.availability, welding_processes = excluded.welding_processes,
    materials = excluded.materials, positions = excluded.positions, certifications = excluded.certifications,
    work_preferences = excluded.work_preferences, travel_availability = excluded.travel_availability,
    professional_roles = excluded.professional_roles, skill_declarations = excluded.skill_declarations;
end;
$$;

revoke all on function public.save_professional_profile_v21(jsonb,jsonb) from public;
grant execute on function public.save_professional_profile_v21(jsonb,jsonb) to authenticated;

comment on column public.professional_profiles.professional_roles is 'V21 role IDs. Legacy positions remain unchanged; no inferred conversion.';
comment on column public.professional_profiles.skill_declarations is 'Member-declared skills and certifications. Contains no verification status.';
commit;
