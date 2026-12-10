begin;

create table public.professional_identity (
  profile_id uuid primary key references public.professional_profiles(profile_id) on delete cascade,
  first_name text not null,
  last_name text not null default '',
  languages text[] not null default '{}',
  contact_email text not null default '',
  phone text not null default '',
  postal_code text not null default '',
  country text not null default '',
  birthday date check (extract(year from birthday) = 2000),
  company_id uuid references public.companies(id) on delete set null,
  school_id uuid references public.training_providers(id) on delete set null,
  check (num_nonnulls(company_id, school_id)<=1),
  check (char_length(btrim(first_name)) between 1 and 120 and char_length(last_name)<=120),
  check (cardinality(languages)<=60 and array_position(languages,null) is null),
  check (char_length(contact_email)<=254 and char_length(phone)<=60 and char_length(postal_code)<=32 and char_length(country)<=160)
);
alter table public.professional_identity enable row level security;
revoke all on public.professional_identity from public, anon, authenticated;
grant select,insert,update on public.professional_identity to authenticated;
create policy own_identity on public.professional_identity for all to authenticated
using (profile_id=auth.uid()) with check (profile_id=auth.uid());

create function public.save_professional_identity_v28(section text,payload jsonb)
returns void language plpgsql security invoker set search_path=public, pg_temp as $$
declare actor uuid:=auth.uid(); org_id uuid:=nullif(payload->>'organisationId','')::uuid; selected_company uuid; selected_school uuid; company_label text:=payload->>'company';
begin
  if not exists(select 1 from profiles where id=actor and status='active' and profile_type='professional') then raise exception 'Professional owner required'; end if;
  if section='about' then
    update profiles set bio=payload->>'bio' where id=actor;
    return;
  end if;
  if section<>'identity' or section is null then raise exception 'Unknown section'; end if;
  if org_id is not null then
    select name,c,s into strict company_label,selected_company,selected_school from (
      select name,id as c,null::uuid as s from companies where id=org_id union all
      select name,null::uuid,id from training_providers where id=org_id
    ) org;
  end if;
  update profiles set display_name=btrim(concat_ws(' ',payload->>'firstName',payload->>'lastName')),
    headline=payload->>'headline',location=payload->>'location' where id=actor;
  update professional_profiles set company_name=company_label,years_experience=(payload->>'years')::int where profile_id=actor;
  insert into professional_identity(profile_id,first_name,last_name,languages,contact_email,phone,postal_code,country,birthday,company_id,school_id)
  values(actor,payload->>'firstName',payload->>'lastName',array(select jsonb_array_elements_text(payload->'languages')),
    payload->>'email',payload->>'phone',payload->>'postalCode',payload->>'country',nullif(payload->>'birthday','')::date,selected_company,selected_school)
  on conflict(profile_id) do update set first_name=excluded.first_name,last_name=excluded.last_name,languages=excluded.languages,
    contact_email=excluded.contact_email,phone=excluded.phone,postal_code=excluded.postal_code,country=excluded.country,
    birthday=excluded.birthday,company_id=excluded.company_id,school_id=excluded.school_id;
end;$$;
revoke all on function public.save_professional_identity_v28(text,jsonb) from public,anon;
grant execute on function public.save_professional_identity_v28(text,jsonb) to authenticated;

alter table public.jobs add column required_languages text[],
  add column minimum_years integer check (minimum_years>=0),
  add column ideal_years integer check (ideal_years>=0 and ideal_years>=minimum_years);
commit;
