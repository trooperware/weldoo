-- Explicit virtual-event platform; no inference from legacy URLs or room generation.
-- Management requires 0023; other optional Events migrations are independent.
alter table public.course_events
  add column event_platform text,
  add constraint course_events_platform_check check (
    event_platform is null or (
      event_platform in ('zoom', 'meet', 'teams', 'other') and type='sector_event'
      and (coalesce(btrim(location),'')='Online' or nullif(btrim(online_url),'') is not null)
      and (status<>'published' or nullif(btrim(online_url),'') is not null)
      and (nullif(btrim(online_url),'') is null or (
        online_url=btrim(online_url) and char_length(online_url)<=500
        and online_url ~* '^https?://[^/[:space:]@]+([/?#][^[:space:]]*)?$'
      ))
    )
  );
