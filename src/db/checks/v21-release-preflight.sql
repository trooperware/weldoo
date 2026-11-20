-- Read-only checks before/after applying 0017 and 0018. No reset or data changes.
with expected(table_name, column_name) as (
  values ('professional_profiles', 'professional_roles'),
         ('professional_profiles', 'skill_declarations'),
         ('companies', 'business_types'), ('companies', 'current_status'),
         ('training_providers', 'business_types'), ('training_providers', 'current_status')
)
select e.table_name, e.column_name, c.column_name is not null as present
from expected e left join information_schema.columns c
  on c.table_schema = 'public' and c.table_name = e.table_name and c.column_name = e.column_name
order by e.table_name, e.column_name;

with expected(signature) as (
  values ('public.save_professional_profile_v21(jsonb,jsonb)'),
         ('public.save_organisation_profile_v21(text,jsonb)')
)
select e.signature, p.oid is not null as present,
       not p.prosecdef as uses_invoker_permissions,
       case when p.oid is not null then has_function_privilege('authenticated', p.oid, 'EXECUTE') else false end as authenticated_can_execute,
       case when p.oid is not null then has_function_privilege('anon', p.oid, 'EXECUTE') else false end as anonymous_can_execute
from expected e left join pg_proc p on p.oid = to_regprocedure(e.signature);

select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('profiles', 'professional_profiles', 'companies', 'training_providers')
order by c.relname;

-- Count duplicate owners without returning their identities.
select 'companies' as table_name, count(*) as owners_with_multiple_entities
from (select owner_profile_id from public.companies group by owner_profile_id having count(*) > 1) duplicates
union all
select 'training_providers', count(*)
from (select owner_profile_id from public.training_providers group by owner_profile_id having count(*) > 1) duplicates;
