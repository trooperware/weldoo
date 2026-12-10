-- Weldoo requires sign-in, but the public API key could still read member data.
-- Signed-out visitors (anon, or anything granted to everyone) lose all access to
-- the public schema. Members and the service role keep exactly what they had.
-- Safe to run again, e.g. after the deferred 0081.
begin;
set local search_path = '';

revoke all on all tables in schema public from public, anon;
revoke all on all sequences in schema public from public, anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;

do $$
declare
  item record;
  member text;
begin
  -- Some functions reach members through PUBLIC: grant them explicitly first.
  for item in
    select p.oid, p.oid::regprocedure::text as signature
    from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
      and has_function_privilege('anon', p.oid, 'execute')
      and not exists (select 1 from pg_catalog.pg_depend d
        where d.classid = 'pg_catalog.pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
  loop
    foreach member in array array['authenticated', 'service_role'] loop
      if has_function_privilege(member, item.oid, 'execute') then
        execute format('grant execute on function %s to %I', item.signature, member);
      end if;
    end loop;
    execute format('revoke execute on function %s from public, anon', item.signature);
  end loop;

  -- Second layer: read policies stop naming signed-out visitors.
  for item in
    select schemaname, tablename, policyname from pg_catalog.pg_policies
    where schemaname in ('public', 'storage')
      and 'anon' = any(roles) and 'authenticated' = any(roles)
  loop
    execute format('alter policy %I on %I.%I to authenticated', item.policyname, item.schemaname, item.tablename);
  end loop;

  if exists (
    select 1 from pg_catalog.pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and (has_table_privilege('anon', c.oid, 'select,insert,update,delete,truncate')
        or has_any_column_privilege('anon', c.oid, 'select,insert,update'))
  ) or exists (
    select 1 from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
      and has_function_privilege('anon', p.oid, 'execute')
      and not exists (select 1 from pg_catalog.pg_depend d
        where d.classid = 'pg_catalog.pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
  ) then
    raise exception 'Signed-out visitors still have access to the public schema.';
  end if;
end $$;

commit;
