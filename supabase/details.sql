-- Personal details for BookIN. Run this in Supabase: SQL Editor > New query.
-- Running it again does no harm and keeps everything people saved.

-- Our server locks (encrypts) every value before it gets here, so this table
-- only holds scrambled text. The keys are never in the database.
create table if not exists public.personal_details (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade
);
alter table public.personal_details
  add column if not exists phone text,
  add column if not exists birth_date text,
  add column if not exists address text,
  add column if not exists emergency_contact text,
  add column if not exists private_email text;

-- Refuses anything that isn't locked, so a mistake in the code can't save a
-- readable phone number or address.
do $$
declare
  name text;
begin
  foreach name in array array['phone', 'birth_date', 'address', 'emergency_contact', 'private_email'] loop
    execute format('alter table public.personal_details drop constraint if exists %I', 'personal_details_' || name || '_check');
    execute format(
      'alter table public.personal_details add constraint %I check (%I ~ %L and char_length(%I) <= 8000)',
      'personal_details_' || name || '_check', name,
      '^(v1|v2\.[0-9a-f]{12})\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$', name
    );
  end loop;
end $$;

-- People can only reach their own row, the same as with wishlists.
alter table public.personal_details enable row level security;
alter table public.personal_details force row level security;

revoke all on public.personal_details from public, anon, authenticated;
grant select,
  insert (phone, birth_date, address, emergency_contact, private_email),
  update (phone, birth_date, address, emergency_contact, private_email)
  on public.personal_details to authenticated;

drop policy if exists "People manage their own details" on public.personal_details;
create policy "People manage their own details" on public.personal_details
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
