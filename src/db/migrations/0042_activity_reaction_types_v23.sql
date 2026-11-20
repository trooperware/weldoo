begin;
alter table public.likes add column reaction_emoji text not null default '👍'
  check (reaction_emoji in ('👍','👏','💡','🔥'));
-- Existing Like creation, uniqueness and RLS remain in force. No new picker/write API.
commit;
