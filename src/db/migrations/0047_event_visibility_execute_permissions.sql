-- Supabase may grant anon EXECUTE through the migration owner's default privileges.
-- Revoking PUBLIC alone in 0046 does not remove that direct grant.
begin;
revoke all on function public.set_event_visibility(uuid,boolean) from public, anon;
grant execute on function public.set_event_visibility(uuid,boolean) to authenticated;
commit;
