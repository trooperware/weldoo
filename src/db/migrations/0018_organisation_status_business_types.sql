begin;

-- Match the existing organisation forms (160/4000) when mirroring into profiles.
-- Professional form limits remain unchanged; this only widens storage constraints.
alter table public.profiles
  drop constraint profiles_display_name_length,
  add constraint profiles_display_name_length check (char_length(display_name) between 2 and 160),
  drop constraint profiles_bio_length,
  add constraint profiles_bio_length check (bio is null or char_length(bio) <= 4000);

-- No inference from sector, company size, courses or published job posts.
create function public.valid_organisation_business_types(items text[])
returns boolean language sql immutable set search_path = public as $$
  select cardinality(items) <= 3
    and array_position(items, null) is null
    and items <@ array['manufacturer_producer','distributor_wholesaler','service_provider']::text[]
    and cardinality(items) = (select count(distinct item) from unnest(items) item);
$$;

alter table public.companies
  add column business_types text[] not null default '{}',
  add column current_status text not null default 'none',
  add constraint companies_business_types_valid check (public.valid_organisation_business_types(business_types)),
  add constraint companies_current_status_valid check (current_status in ('none','hiring'));

alter table public.training_providers
  add column business_types text[] not null default '{}',
  add column current_status text not null default 'none',
  add constraint training_providers_business_types_valid check (public.valid_organisation_business_types(business_types)),
  add constraint training_providers_current_status_valid check (current_status in ('none','hiring'));

-- One transaction updates the entity and its base profile. Invoker rights keep RLS.
-- The owner comes exclusively from auth.uid(); entity IDs in the payload are ignored.
create function public.save_organisation_profile_v21(entity_type text, entity_data jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  owner_id uuid := auth.uid();
  saved_id uuid;
  entity_count integer;
  company_data public.companies;
  provider_data public.training_providers;
  saved_business_types text[];
  saved_status text;
  profile_headline text;
begin
  if owner_id is null or entity_type not in ('company','training_provider') or entity_type is null
    or not exists (select 1 from public.profiles where id = owner_id and profile_type::text = entity_type and status = 'active')
  then
    raise exception 'Only the current active organisation may edit this profile' using errcode = '42501';
  end if;
  -- Serialize concurrent creates through this RPC without changing legacy owner data.
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));

  if entity_type = 'company' then
    select count(*) into entity_count from public.companies where owner_profile_id = owner_id;
    if entity_count > 1 then raise exception 'Multiple company profiles require resolution before editing' using errcode = '21000'; end if;
    select id, business_types, current_status into saved_id, saved_business_types, saved_status
      from public.companies where owner_profile_id = owner_id for update;
    company_data := jsonb_populate_record(null::public.companies, entity_data);
    profile_headline := company_data.sector;
    if saved_id is null then
      insert into public.companies (owner_profile_id, name, sector, company_size, location, description, website_url, contact_email, logo_url, cover_url, business_types, current_status)
      values (owner_id, company_data.name, company_data.sector, company_data.company_size, company_data.location, company_data.description, company_data.website_url, company_data.contact_email, company_data.logo_url, company_data.cover_url,
        case when entity_data ? 'business_types' then company_data.business_types else '{}' end,
        case when entity_data ? 'current_status' then company_data.current_status else 'none' end)
      returning id into saved_id;
    else
      update public.companies set name = company_data.name, sector = company_data.sector, company_size = company_data.company_size,
        location = company_data.location, description = company_data.description, website_url = company_data.website_url,
        contact_email = company_data.contact_email, logo_url = company_data.logo_url, cover_url = company_data.cover_url,
        business_types = case when entity_data ? 'business_types' then company_data.business_types else saved_business_types end,
        current_status = case when entity_data ? 'current_status' then company_data.current_status else saved_status end
      where id = saved_id and owner_profile_id = owner_id;
      if not found then raise exception 'Company cannot be updated' using errcode = '42501'; end if;
    end if;
  else
    select count(*) into entity_count from public.training_providers where owner_profile_id = owner_id;
    if entity_count > 1 then raise exception 'Multiple training providers require resolution before editing' using errcode = '21000'; end if;
    select id, business_types, current_status into saved_id, saved_business_types, saved_status
      from public.training_providers where owner_profile_id = owner_id for update;
    provider_data := jsonb_populate_record(null::public.training_providers, entity_data);
    profile_headline := nullif(array_to_string(provider_data.training_types, ', '), '');
    if saved_id is null then
      insert into public.training_providers (owner_profile_id, name, location, description, website_url, contact_email, training_types, logo_url, cover_url, business_types, current_status)
      values (owner_id, provider_data.name, provider_data.location, provider_data.description, provider_data.website_url, provider_data.contact_email, coalesce(provider_data.training_types, '{}'), provider_data.logo_url, provider_data.cover_url,
        case when entity_data ? 'business_types' then provider_data.business_types else '{}' end,
        case when entity_data ? 'current_status' then provider_data.current_status else 'none' end)
      returning id into saved_id;
    else
      update public.training_providers set name = provider_data.name, location = provider_data.location,
        description = provider_data.description, website_url = provider_data.website_url, contact_email = provider_data.contact_email,
        training_types = coalesce(provider_data.training_types, '{}'), logo_url = provider_data.logo_url, cover_url = provider_data.cover_url,
        business_types = case when entity_data ? 'business_types' then provider_data.business_types else saved_business_types end,
        current_status = case when entity_data ? 'current_status' then provider_data.current_status else saved_status end
      where id = saved_id and owner_profile_id = owner_id;
      if not found then raise exception 'Training provider cannot be updated' using errcode = '42501'; end if;
    end if;
  end if;

  update public.profiles set display_name = entity_data->>'name', headline = profile_headline,
    bio = entity_data->>'description', location = entity_data->>'location', website_url = entity_data->>'website_url',
    avatar_url = entity_data->>'logo_url', cover_url = entity_data->>'cover_url'
  where id = owner_id;
  if not found then raise exception 'Profile cannot be updated' using errcode = '42501'; end if;
  return saved_id;
end;
$$;

revoke all on function public.save_organisation_profile_v21(text,jsonb) from public;
grant execute on function public.save_organisation_profile_v21(text,jsonb) to authenticated;

comment on column public.companies.business_types is 'V21 business type IDs, independent of sector and company size.';
comment on column public.training_providers.business_types is 'V21 business type IDs, independent of training types.';
comment on column public.companies.current_status is 'Owner-declared Hiring or no status, independent of job posts.';
comment on column public.training_providers.current_status is 'Owner-declared Hiring or no status, independent of job posts.';
commit;
