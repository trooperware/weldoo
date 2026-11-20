begin;
alter table public.jobs add column hidden_previous_status text;
alter table public.jobs add constraint jobs_hidden_state check(hidden_previous_status is null or (status='archived' and hidden_previous_status in ('draft','published')));
commit;
