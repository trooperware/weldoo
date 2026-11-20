begin;
alter table public.course_events drop constraint event_hidden_state;
alter table public.course_events add constraint event_hidden_state check(hidden_previous_status is null or (status='archived' and hidden_previous_status in ('draft','published')));
create function public.set_course_visibility(course_uuid uuid,make_hidden boolean) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare item public.course_events;
begin
 select * into item from public.course_events where id=course_uuid and type<>'sector_event' for update;
 if not found or not public.can_manage_course(item.training_provider_id,item.company_id) then raise exception 'Course not found' using errcode='42501'; end if;
 if make_hidden then
 if item.hidden_previous_status is null then
 if item.status not in ('draft','published') then raise exception 'Only draft or published courses can be hidden' using errcode='23514'; end if;
 update public.course_events set hidden_previous_status=item.status::text,status='archived',archived_at=now() where id=item.id;
 end if;
 elsif item.hidden_previous_status is not null then
 update public.course_events set status=item.hidden_previous_status::public.publication_status,hidden_previous_status=null,archived_at=null where id=item.id;
 end if;
 return jsonb_build_object('courseId',item.id,'hidden',make_hidden);
end;$$;
revoke all on function public.set_course_visibility(uuid,boolean) from public;
grant execute on function public.set_course_visibility(uuid,boolean) to authenticated;
create or replace function public.save_academy_course(course_uuid uuid, metadata jsonb, material jsonb, authoring jsonb, expected_updated_at timestamptz default null) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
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
 update public.course_events set type=row_data.type,level=row_data.level,title=row_data.title,description=row_data.description,cover_path=row_data.cover_path,course_roles=row_data.course_roles,course_language=row_data.course_language,course_instructor=row_data.course_instructor,duration_text=row_data.duration_text,price_text=row_data.price_text,starts_at=row_data.starts_at,ends_at=row_data.ends_at,capacity=row_data.capacity,location=row_data.location,event_address=row_data.event_address,event_city=row_data.event_city,event_country=row_data.event_country,external_registration_url=row_data.external_registration_url,expectations=row_data.expectations,agenda_days=case when existing.type='webinar' and row_data.type='webinar' then existing.agenda_days else row_data.agenda_days end,speakers=case when existing.type='webinar' and row_data.type='webinar' then existing.speakers else row_data.speakers end,status=case when existing.hidden_previous_status is not null then 'archived'::public.publication_status else row_data.status end,hidden_previous_status=case when existing.hidden_previous_status is not null then row_data.status::text else null end,published_at=case when row_data.status='published' then coalesce(existing.published_at,now()) else existing.published_at end where id=course_uuid returning * into result;
 else
 if expected_updated_at is not null then raise exception 'Course unavailable' using errcode='40001'; end if;
 insert into public.course_events(id,training_provider_id,company_id,created_by_profile_id,type,level,title,description,cover_path,course_roles,course_language,course_instructor,duration_text,price_text,starts_at,ends_at,capacity,location,event_address,event_city,event_country,external_registration_url,expectations,agenda_days,speakers,status,published_at) values(course_uuid,row_data.training_provider_id,row_data.company_id,auth.uid(),row_data.type,row_data.level,row_data.title,row_data.description,row_data.cover_path,row_data.course_roles,row_data.course_language,row_data.course_instructor,row_data.duration_text,row_data.price_text,row_data.starts_at,row_data.ends_at,row_data.capacity,row_data.location,row_data.event_address,row_data.event_city,row_data.event_country,row_data.external_registration_url,row_data.expectations,row_data.agenda_days,row_data.speakers,row_data.status,case when row_data.status='published' then now() else null end) returning * into result;
 end if;
 if result.type='online_course' then insert into public.course_curricula(course_id,chapters) values(course_uuid,material) on conflict(course_id) do update set chapters=excluded.chapters,updated_at=now(); else delete from public.course_curricula where course_id=course_uuid; end if;
 insert into public.course_authoring_drafts values(course_uuid,authoring) on conflict(course_id) do update set payload=excluded.payload;
 return jsonb_build_object('id',result.id,'updatedAt',result.updated_at,'status',result.status);
end;$$;
commit;
