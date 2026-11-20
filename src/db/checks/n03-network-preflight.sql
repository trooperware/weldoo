-- Read-only N03 activation checks. Apply no SQL from this file as a migration.
select p.oid is not null as present, p.prosecdef as uses_definer_permissions,
  p.proconfig as function_settings,
  case when p.oid is not null then has_function_privilege('authenticated',p.oid,'execute') else false end as authenticated_can_execute,
  case when p.oid is not null then has_function_privilege('anon',p.oid,'execute') else false end as anonymous_can_execute
from (values ('public.network_mutual_connections_v21(uuid[],uuid,integer)')) expected(signature)
left join pg_proc p on p.oid = to_regprocedure(expected.signature);

select indexname, indexdef from pg_indexes where schemaname='public' and indexname in (
  'connections_accepted_requester_recipient_idx','connections_accepted_recipient_requester_idx'
) order by indexname;

select relrowsecurity as connections_rls_enabled from pg_class
where oid = 'public.connections'::regclass;
