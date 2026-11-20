select name as check_name,to_regclass('public.'||name) is not null as passed
from unnest(array['course_events_provider_management_order_idx','course_event_interests_management_order_idx']) name;
