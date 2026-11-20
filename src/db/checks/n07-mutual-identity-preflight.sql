-- Read-only metadata check. A revision marker does not replace payload/permission tests.
select p.oid is not null as present,
  coalesce(obj_description(p.oid, 'pg_proc') like 'N07:%', false) as organisation_identity_revision,
  p.prosecdef as uses_definer_permissions, p.proconfig as function_settings,
  case when p.oid is not null then has_function_privilege('authenticated', p.oid, 'execute') else false end as authenticated_can_execute,
  case when p.oid is not null then has_function_privilege('anon', p.oid, 'execute') else false end as anonymous_can_execute,
  obj_description(p.oid, 'pg_proc') as implementation
from (values ('public.network_mutual_connections_v21(uuid[],uuid,integer)')) expected(signature)
left join pg_proc p on p.oid = to_regprocedure(expected.signature);

select indexname from pg_indexes where schemaname = 'public'
  and indexname in ('companies_owner_profile_id_idx', 'training_providers_owner_profile_id_idx')
order by indexname;

select relname, relrowsecurity as rls_enabled from pg_class
where oid in ('public.connections'::regclass, 'public.profiles'::regclass,
  'public.companies'::regclass, 'public.training_providers'::regclass)
order by relname;
