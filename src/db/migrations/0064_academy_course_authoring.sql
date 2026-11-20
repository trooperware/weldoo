begin;
alter table public.course_events alter column training_provider_id drop not null;
alter table public.course_events add column company_id uuid references public.companies(id) on delete cascade;
alter table public.course_events add constraint course_organisation_check check ((training_provider_id is not null and company_id is null) or (training_provider_id is null and company_id is not null and type<>'sector_event'));
alter table public.course_events drop constraint course_events_title_length, drop constraint course_events_description_length;
alter table public.course_events add constraint course_events_title_length check(char_length(title) between 1 and 180 and (type<>'sector_event' or char_length(title)>=3)), add constraint course_events_description_length check(char_length(description)<=10000 and (case when type='sector_event' then char_length(description)>=20 when status='published' then char_length(btrim(description))>=1 else true end));
create function public.can_manage_course(provider_uuid uuid, company_uuid uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select public.can_manage_academy(provider_uuid) or exists(select 1 from public.companies c join public.profiles p on p.id=c.owner_profile_id where c.id=company_uuid and p.id=auth.uid() and p.profile_type='company' and p.status='active' and p.onboarding_completed);
$$;
revoke all on function public.can_manage_course(uuid,uuid) from public;
grant execute on function public.can_manage_course(uuid,uuid) to authenticated;
create policy course_company_read on public.course_events for select to authenticated using(public.can_manage_course(training_provider_id,company_id));
create policy course_company_insert on public.course_events for insert to authenticated with check(type<>'sector_event' and created_by_profile_id=auth.uid() and public.can_manage_course(training_provider_id,company_id));
create policy course_company_update on public.course_events for update to authenticated using(type<>'sector_event' and public.can_manage_course(training_provider_id,company_id)) with check(type<>'sector_event' and public.can_manage_course(training_provider_id,company_id));
create policy course_company_delete on public.course_events for delete to authenticated using(type<>'sector_event' and public.can_manage_course(training_provider_id,company_id));
create or replace function public.protect_academy_organizer() returns trigger language plpgsql set search_path=public as $$ begin
 if auth.uid() is not null and not public.current_profile_is_admin() and (new.training_provider_id is distinct from old.training_provider_id or new.company_id is distinct from old.company_id or new.created_by_profile_id is distinct from old.created_by_profile_id) then raise exception 'Academy organizer and creator cannot be changed' using errcode='23514'; end if;return new;end;$$;
drop policy curriculum_owner on public.course_curricula;
create policy curriculum_owner on public.course_curricula for all to authenticated using(exists(select 1 from public.course_events c where c.id=course_id and c.type='online_course' and public.can_manage_course(c.training_provider_id,c.company_id))) with check(exists(select 1 from public.course_events c where c.id=course_id and c.type='online_course' and public.can_manage_course(c.training_provider_id,c.company_id)));
create table public.course_authoring_drafts(course_id uuid primary key references public.course_events(id) on delete cascade,payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=2500000));
alter table public.course_authoring_drafts enable row level security;
grant select,insert,update,delete on public.course_authoring_drafts to authenticated;
create policy course_authoring_owner on public.course_authoring_drafts for all to authenticated using(exists(select 1 from public.course_events c where c.id=course_id and public.can_manage_course(c.training_provider_id,c.company_id))) with check(exists(select 1 from public.course_events c where c.id=course_id and public.can_manage_course(c.training_provider_id,c.company_id)));
-- Invoker transaction: RLS and immutable-organizer/asset triggers apply to every statement.
create function public.save_academy_course(course_uuid uuid, metadata jsonb, material jsonb, authoring jsonb, expected_updated_at timestamptz default null) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare row_data public.course_events; existing public.course_events; result public.course_events;
begin
 if not public.can_create_courses() then raise exception 'Forbidden' using errcode='42501'; end if;
 row_data:=jsonb_populate_record(null::public.course_events,metadata);
 if row_data.type not in ('online_course','webinar','in_person_course') or row_data.status not in ('draft','published') or row_data.type is null or row_data.status is null then raise exception 'Invalid course' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(course_uuid::text,0));
 select * into existing from public.course_events where id=course_uuid for update;
 if found then
 if not public.can_manage_course(existing.training_provider_id,existing.company_id) then raise exception 'Forbidden' using errcode='42501'; end if;
 if expected_updated_at is distinct from existing.updated_at then raise exception 'Course changed; reload before saving' using errcode='40001'; end if;
 update public.course_events set type=row_data.type,level=row_data.level,title=row_data.title,description=row_data.description,cover_path=row_data.cover_path,course_roles=row_data.course_roles,course_language=row_data.course_language,course_instructor=row_data.course_instructor,duration_text=row_data.duration_text,price_text=row_data.price_text,starts_at=row_data.starts_at,ends_at=row_data.ends_at,capacity=row_data.capacity,location=row_data.location,event_address=row_data.event_address,event_city=row_data.event_city,event_country=row_data.event_country,external_registration_url=row_data.external_registration_url,expectations=row_data.expectations,agenda_days=row_data.agenda_days,speakers=row_data.speakers,status=row_data.status,published_at=case when row_data.status='published' then coalesce(existing.published_at,now()) else existing.published_at end where id=course_uuid returning * into result;
 else
 if expected_updated_at is not null then raise exception 'Course unavailable' using errcode='40001'; end if;
 insert into public.course_events(id,training_provider_id,company_id,created_by_profile_id,type,level,title,description,cover_path,course_roles,course_language,course_instructor,duration_text,price_text,starts_at,ends_at,capacity,location,event_address,event_city,event_country,external_registration_url,expectations,agenda_days,speakers,status,published_at) values(course_uuid,row_data.training_provider_id,row_data.company_id,auth.uid(),row_data.type,row_data.level,row_data.title,row_data.description,row_data.cover_path,row_data.course_roles,row_data.course_language,row_data.course_instructor,row_data.duration_text,row_data.price_text,row_data.starts_at,row_data.ends_at,row_data.capacity,row_data.location,row_data.event_address,row_data.event_city,row_data.event_country,row_data.external_registration_url,row_data.expectations,row_data.agenda_days,row_data.speakers,row_data.status,case when row_data.status='published' then now() else null end) returning * into result;
 end if;
 if result.type='online_course' then insert into public.course_curricula(course_id,chapters) values(course_uuid,material) on conflict(course_id) do update set chapters=excluded.chapters,updated_at=now(); else delete from public.course_curricula where course_id=course_uuid; end if;
 insert into public.course_authoring_drafts values(course_uuid,authoring) on conflict(course_id) do update set payload=excluded.payload;
 return jsonb_build_object('id',result.id,'updatedAt',result.updated_at,'status',result.status);
end;$$;
revoke all on function public.save_academy_course(uuid,jsonb,jsonb,jsonb,timestamptz) from public;
grant execute on function public.save_academy_course(uuid,jsonb,jsonb,jsonb,timestamptz) to authenticated;
commit;
