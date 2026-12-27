-- Limits, saved problems and backups for BookIN. Run bookings.sql first, then run this
-- in Supabase: SQL Editor > New query. Running it again does no harm.

-- How often someone tried something, such as logging in. The website runs on several
-- servers at once, so they count here together. "key" is scrambled (hashed) by our
-- server, so there are no emails or IP addresses in this table.
create table if not exists public.tries (
  key text primary key check (char_length(key) <= 64),
  count int not null,
  ends_at timestamptz not null
);
create index if not exists tries_ends_at_idx on public.tries (ends_at);

-- What went wrong on the website. Look at it in Supabase: Table Editor > problems.
create table if not exists public.problems (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  place text not null check (char_length(place) <= 200),
  reason text not null check (char_length(reason) <= 500)
);
create index if not exists problems_created_at_idx on public.problems (created_at);

-- Only our server, with the secret key ("service_role"), gets in.
alter table public.tries enable row level security;
alter table public.problems enable row level security;
revoke all on public.tries, public.problems from public, anon, authenticated, service_role;
grant select, insert on public.problems to service_role;

-- Counts one try for every limit in the list, such as
-- [{"key": "abc", "max": 5, "minutes": 15}]. Says false when any of them is used up.
create or replace function public.count_tries(limits jsonb)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  item record;
  new_count int;
  is_allowed boolean := true;
begin
  -- Always in the same order, so two visitors never wait for each other in a circle.
  for item in
    select * from jsonb_to_recordset(limits) as wanted (key text, max int, minutes int) order by wanted.key
  loop
    insert into public.tries as old (key, count, ends_at)
    values (item.key, 1, now() + make_interval(mins => item.minutes))
    on conflict (key) do update set
      count = case when old.ends_at <= now() then 1 else old.count + 1 end,
      ends_at = case when old.ends_at <= now() then excluded.ends_at else old.ends_at end
    returning count into new_count;
    if new_count > item.max then
      is_allowed := false;
    end if;
  end loop;
  return is_allowed;
end;
$$;

-- After the right password, earlier wrong tries don't count anymore.
create or replace function public.forget_tries(old_key text)
returns void
language sql security definer
set search_path = ''
as $$
  delete from public.tries where key = old_key;
$$;

-- The daily check (app/api/daily) uses this, so these two tables stay small.
create or replace function public.clean_up()
returns void
language sql security definer
set search_path = ''
as $$
  delete from public.tries where ends_at <= now();
  delete from public.problems where created_at < now() - interval '30 days';
$$;

revoke all on function public.count_tries, public.forget_tries, public.clean_up from public, anon, authenticated;
grant execute on function public.count_tries, public.forget_tries, public.clean_up to service_role;

-- "npm run backup" reads these.
grant select on public.hosts, public.listings, public.rooms, public.booked_dates, public.reviews,
  public.bookings, public.discounts, public.wishlists, public.wishlist_items, public.personal_details
  to service_role;

notify pgrst, 'reload schema';
