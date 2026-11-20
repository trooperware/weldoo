begin;
alter table public.message_conversation_participants add column starred boolean not null default false, add column inbox_deleted_at timestamptz;
create function public.set_conversation_preference_v23(target_conversation uuid, preference text, enabled boolean default false)
returns void language plpgsql security invoker set search_path=public as $$
begin
 if auth.uid() is null or not exists(select 1 from profiles where id=auth.uid() and status='active') then raise exception 'Active member required' using errcode='42501'; end if;
 if preference is null or preference not in ('star','delete') then raise exception 'Invalid preference'; end if;
 update message_conversation_participants set starred=case when preference='star' then enabled else false end,
 inbox_deleted_at=case when preference='delete' then now() else inbox_deleted_at end,
 last_read_at=case when preference='delete' then now() else last_read_at end
 where conversation_id=target_conversation and profile_id=auth.uid();
 if not found then raise exception 'Conversation unavailable' using errcode='42501'; end if;
end; $$;
revoke all on function public.set_conversation_preference_v23(uuid,text,boolean) from public,anon;
grant execute on function public.set_conversation_preference_v23(uuid,text,boolean) to authenticated;
commit;
