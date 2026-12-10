-- Sector events have one organiser, using the same two organisation tables as courses.
begin;

alter table public.course_events drop constraint course_organisation_check;
alter table public.course_events add constraint course_organisation_check
  check (num_nonnulls(training_provider_id, company_id) = 1);

create policy event_company_insert on public.course_events for insert to authenticated
  with check (type = 'sector_event' and company_id is not null
    and created_by_profile_id = auth.uid() and public.can_manage_course(null, company_id));
create policy event_company_update on public.course_events for update to authenticated
  using (type = 'sector_event' and company_id is not null and public.can_manage_course(null, company_id))
  with check (type = 'sector_event' and company_id is not null and public.can_manage_course(null, company_id));
create policy event_company_delete on public.course_events for delete to authenticated
  using (type = 'sector_event' and company_id is not null and public.can_manage_course(null, company_id));

-- Company assets stay private until attached to a published event. School policies still apply.
create policy event_company_asset_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('event-covers', 'event-speaker-photos')
    and name ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$')
    and exists (select 1 from public.companies c where c.owner_profile_id=auth.uid() and public.can_manage_course(null,c.id)));
create policy event_company_asset_read on storage.objects for select to authenticated
  using (bucket_id in ('event-covers', 'event-speaker-photos') and split_part(name,'/',1)=auth.uid()::text
    and exists (select 1 from public.companies c where c.owner_profile_id=auth.uid() and public.can_manage_course(null,c.id)));
create policy event_company_asset_delete_unlinked on storage.objects for delete to authenticated
  using (bucket_id in ('event-covers', 'event-speaker-photos') and split_part(name,'/',1)=auth.uid()::text
    and exists (select 1 from public.companies c where c.owner_profile_id=auth.uid() and public.can_manage_course(null,c.id))
    and not exists (select 1 from public.course_events e where e.cover_path=name
      or e.speakers @> jsonb_build_array(jsonb_build_object('photoPath',name))));

create or replace function public.set_event_visibility(event_uuid uuid,make_hidden boolean) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare item public.course_events;
begin
 select * into item from public.course_events where id=event_uuid and type='sector_event' for update;
 if not found or not public.can_manage_course(item.training_provider_id,item.company_id) then raise exception 'Event not found' using errcode='42501'; end if;
 if make_hidden then
  if item.hidden_previous_status is null then
   if item.status not in ('draft','published') then raise exception 'Only draft or published events can be hidden' using errcode='23514'; end if;
   update public.course_events set hidden_previous_status=item.status::text,status='archived',archived_at=now() where id=item.id;
  end if;
 else
  if item.hidden_previous_status is not null then
   update public.course_events set status=item.hidden_previous_status::public.publication_status,hidden_previous_status=null,archived_at=null where id=item.id;
  end if;
 end if;
 return jsonb_build_object('eventId',item.id,'hidden',make_hidden);
end $$;

notify pgrst,'reload schema';
commit;
