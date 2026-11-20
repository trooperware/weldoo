-- Read only. Run after checking the baseline message migrations and 0020.
select p.oid is not null as direct_message_rpc_present,
  p.prosecdef as uses_definer_permissions, p.proconfig as function_settings,
  case when p.oid is not null then has_function_privilege('authenticated',p.oid,'execute') else false end as authenticated_can_send,
  case when p.oid is not null then has_function_privilege('anon',p.oid,'execute') else false end as anonymous_can_send
from (values ('public.send_direct_message(uuid,text)')) expected(signature)
left join pg_proc p on p.oid=to_regprocedure(expected.signature);

select exists (
  select 1 from pg_trigger t where t.tgrelid='public.message_conversation_participants'::regclass
    and t.tgname='message_participants_direct_identity' and t.tgenabled<>'D'
) as participant_identity_guard_enabled;

select relname as table_name, relrowsecurity as rls_enabled from pg_class
where oid in ('public.message_conversations'::regclass,'public.message_conversation_participants'::regclass,'public.messages'::regclass)
order by relname;

-- Aggregate only; no participant IDs or message bodies are returned.
with direct_rooms as (
  select conversation_id, array_agg(profile_id order by profile_id) as pair
  from public.message_conversation_participants group by conversation_id having count(*)=2
), duplicate_pairs as (select pair from direct_rooms group by pair having count(*)>1)
select count(*) as pairs_with_multiple_existing_direct_rooms from duplicate_pairs;
