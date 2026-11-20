-- Explicit optional street address. Legacy location and discovery metadata are unchanged.
-- Management requires 0023; independent of optional 0022/0024/0025/0026.
alter table public.course_events
  add column event_address text,
  add constraint course_events_address_check check (
    event_address is null or (
      event_address=btrim(event_address) and char_length(event_address) between 1 and 240
      and event_address !~ '[[:cntrl:]]' and event_address !~ '^[[:space:]]*$'
      and type='sector_event' and nullif(btrim(online_url),'') is null and coalesce(btrim(location),'')<>'Online'
    )
  );
