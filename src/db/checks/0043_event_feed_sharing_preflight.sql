-- Read-only checks before enabling WELDOO_EVENT_FEED_SHARING_V23_ENABLED.
select 'share relation exists' as check_name, to_regclass('public.post_event_shares') is not null as passed
union all select 'RLS enabled', coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.post_event_shares')),false)
union all select 'event lookup index', to_regclass('public.post_event_shares_event_idx') is not null
union all select 'invoker RPC', exists(select 1 from pg_proc where oid=to_regprocedure('public.share_event_to_feed(uuid,uuid,text)') and not prosecdef)
union all select 'guest cannot publish', not has_function_privilege('anon','public.share_event_to_feed(uuid,uuid,text)','execute');
