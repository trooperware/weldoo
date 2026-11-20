create index if not exists contact_requests_unread_recipient_created_at_idx
on public.contact_requests(recipient_profile_id, created_at desc)
where read_at is null and archived_at is null;
