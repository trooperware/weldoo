-- Read-only. Before 0083 it lists what signed-out visitors can reach; afterwards it must return no rows.
select 'table' as kind, c.oid::regclass::text as name
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
  and (has_table_privilege('anon', c.oid, 'select,insert,update,delete,truncate')
    or has_any_column_privilege('anon', c.oid, 'select,insert,update'))
union all
select 'function', p.oid::regprocedure::text
from pg_proc p
where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
  and has_function_privilege('anon', p.oid, 'execute')
  and not exists (select 1 from pg_depend d
    where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
union all
select 'policy', schemaname || '.' || tablename || ': ' || policyname
from pg_policies
where schemaname in ('public', 'storage') and permissive = 'PERMISSIVE'
  and roles && array['anon', 'public']::name[]
order by 1, 2;
