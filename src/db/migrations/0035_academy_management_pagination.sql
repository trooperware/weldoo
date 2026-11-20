-- Bounded owner management and incoming interest pages; no data or permission changes.
create index course_events_provider_management_order_idx on public.course_events(training_provider_id,created_at desc,id);
create index course_event_interests_management_order_idx on public.course_event_interests(course_event_id,created_at desc,id);
