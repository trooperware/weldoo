-- Requires 0023. Archived is the existing non-public state; preserve the original state when hidden.
begin;
alter table public.course_events add column hidden_previous_status text;
alter table public.course_events add constraint event_hidden_state check(hidden_previous_status is null or (type='sector_event' and status='archived' and hidden_previous_status in ('draft','published')));
create function public.set_event_visibility(event_uuid uuid,make_hidden boolean) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare item public.course_events;
begin
 select * into item from public.course_events where id=event_uuid and type='sector_event' for update;
 if not found or not public.can_manage_academy(item.training_provider_id) then raise exception 'Event not found' using errcode='42501'; end if;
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
revoke all on function public.set_event_visibility(uuid,boolean) from public;
grant execute on function public.set_event_visibility(uuid,boolean) to authenticated;
commit;
