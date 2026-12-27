-- Wishlists for BookIN. Run this once in Supabase: SQL Editor > New query.
-- Running it again does no harm.

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 50),
  created_at timestamptz not null default now()
);
create index if not exists wishlists_user_id_idx on public.wishlists (user_id);

create table if not exists public.wishlist_items (
  wishlist_id uuid not null references public.wishlists (id) on delete cascade,
  listing_id text not null check (char_length(listing_id) between 1 and 100),
  created_at timestamptz not null default now(),
  primary key (wishlist_id, listing_id)
);

-- Row Level Security: the database itself checks who owns each row, so a
-- mistake in the website's code can't show one person's wishlist to another.
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;

-- Visitors who aren't logged in ("anon") get nothing. Logged-in people get only
-- what the site needs. They can't choose user_id, the database fills it in.
revoke all on public.wishlists, public.wishlist_items from anon, authenticated;
grant select, delete, insert (name), update (name) on public.wishlists to authenticated;
grant select, delete, insert (wishlist_id, listing_id) on public.wishlist_items to authenticated;

drop policy if exists "People manage their own wishlists" on public.wishlists;
create policy "People manage their own wishlists" on public.wishlists
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "People manage places in their own wishlists" on public.wishlist_items;
create policy "People manage places in their own wishlists" on public.wishlist_items
  for all to authenticated
  using (wishlist_id in (select id from public.wishlists where user_id = (select auth.uid())))
  with check (wishlist_id in (select id from public.wishlists where user_id = (select auth.uid())));
