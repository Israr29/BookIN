-- Homes and hotels for BookIN. Run this in Supabase: SQL Editor > New query.
-- Then run listings-data.sql, which adds the sample places.
-- Running it again does no harm.

create table if not exists public.hosts (
  id text primary key,
  name text not null,
  hosting_since int not null,
  about text not null
);

create table if not exists public.listings (
  id text primary key check (id ~ '^[a-z0-9-]{1,100}$'),
  type text not null check (type in ('home', 'hotel')),
  title text not null,
  city text not null,
  country text not null,
  place text generated always as (city || ', ' || country) stored, -- what people search in
  latitude double precision not null,
  longitude double precision not null,
  description text not null,
  amenities text[] not null default '{}',
  photos jsonb not null,
  scores jsonb not null,
  host_id text not null references public.hosts (id),
  rating numeric(3, 2) not null check (rating between 0 and 5),
  review_count int not null default 0 check (review_count >= 0),
  sort_order int not null default 0, -- lower numbers are shown first

  -- Only homes have these. A hotel has rows in the rooms table instead.
  property_type text,
  guests int,
  bedrooms int,
  beds int,
  bathrooms int,
  price_per_night int, -- US dollars
  cleaning_fee int,
  check (
    type = 'hotel'
    or num_nulls(property_type, guests, bedrooms, beds, bathrooms, price_per_night, cleaning_fee) = 0
  )
);

create table if not exists public.rooms (
  listing_id text not null references public.listings (id) on delete cascade,
  id text not null,
  name text not null,
  beds text not null,
  guests int not null check (guests > 0),
  price_per_night int not null check (price_per_night > 0),
  rooms_left int not null check (rooms_left >= 0), -- how many BookIN can sell per night
  sort_order int not null default 0,
  primary key (listing_id, id)
);

-- Nights when a home or a hotel room is taken. The checkout day is free for the
-- next guest.
create table if not exists public.booked_dates (
  listing_id text not null references public.listings (id) on delete cascade,
  first_night date not null,
  checkout_day date not null check (checkout_day > first_night)
);
alter table public.booked_dates
  add column if not exists id bigint generated always as identity,
  add column if not exists room_id text, -- empty for homes
  add column if not exists booking_id uuid unique,
  -- While someone is paying we hold the dates until this time. Empty means booked.
  add column if not exists held_until timestamptz;

create extension if not exists btree_gist with schema extensions;
alter table public.booked_dates drop constraint if exists booked_dates_pkey;
alter table public.booked_dates add constraint booked_dates_pkey primary key (id);
alter table public.booked_dates drop constraint if exists booked_dates_room_fkey;
alter table public.booked_dates add constraint booked_dates_room_fkey
  foreign key (listing_id, room_id) references public.rooms (listing_id, id) on delete cascade;
-- The database itself refuses two stays in one home that overlap, even when two
-- people press the button in the same second.
alter table public.booked_dates drop constraint if exists booked_dates_no_overlap;
alter table public.booked_dates add constraint booked_dates_no_overlap
  exclude using gist (listing_id with =, daterange(first_night, checkout_day) with &&)
  where (room_id is null);

create table if not exists public.reviews (
  id text primary key,
  listing_id text not null references public.listings (id) on delete cascade,
  author text not null,
  rating int not null check (rating between 1 and 5),
  date date not null,
  text text not null
);

-- An index works like the index of a book: the database jumps to the right rows
-- instead of reading them all. The primary keys above already have one.
create extension if not exists pg_trgm with schema extensions;
create index if not exists listings_place_idx on public.listings using gin (place extensions.gin_trgm_ops);
create index if not exists listings_country_idx on public.listings (country, sort_order);
create index if not exists listings_type_idx on public.listings (type, sort_order);
create index if not exists listings_price_idx on public.listings (price_per_night);
create index if not exists listings_host_id_idx on public.listings (host_id);
create index if not exists booked_dates_listing_id_idx on public.booked_dates (listing_id, first_night);
create index if not exists reviews_listing_id_idx on public.reviews (listing_id, date desc);

-- Everyone may read these tables, and nobody can change them through the
-- website. Only you can, in the Supabase dashboard.
do $$
declare
  name text;
begin
  foreach name in array array['hosts', 'listings', 'rooms', 'booked_dates', 'reviews'] loop
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on public.%I from public, anon, authenticated', name);
    execute format('grant select on public.%I to anon, authenticated', name);
    execute format('drop policy if exists "Everyone can read" on public.%I', name);
    execute format('create policy "Everyone can read" on public.%I for select to anon, authenticated using (true)', name);
  end loop;
end $$;

-- Visitors see which dates are taken, but not by which booking. A hold that ran
-- out no longer counts.
revoke select on public.booked_dates from anon, authenticated;
grant select (listing_id, room_id, first_night, checkout_day) on public.booked_dates to anon, authenticated;
drop policy if exists "Everyone can read" on public.booked_dates;
create policy "Everyone can read" on public.booked_dates
  for select to anon, authenticated using (held_until is null or held_until > now());

-- How many rooms of one kind are taken on the busiest night of a stay. That is always the
-- first night, or a night when another stay starts. We only count on those, so a very long
-- stay doesn't take long.
create or replace function public.count_taken_rooms(hotel_id text, wanted_room text, from_day date, to_day date)
returns int
language sql stable
set search_path = ''
as $$
  select coalesce(max(taken), 0)::int
  from (
    select count(*) as taken
    from (
      select from_day as night
      union
      select first_night from public.booked_dates
      where listing_id = hotel_id and room_id = wanted_room and from_day < first_night and first_night < to_day
    ) as busy
    join public.booked_dates as stay
      on stay.listing_id = hotel_id and stay.room_id = wanted_room
      and stay.first_night <= night and night < stay.checkout_day
    group by night
  ) as nights
$$;

-- Finds places for the search page and the homepage rows. Every filter that is
-- left out is ignored. The website asks for a few rows at a time.
-- Older versions had fewer filters. Two versions would confuse the database, so
-- they go first.
do $$
declare
  old regprocedure;
begin
  for old in
    select oid::regprocedure from pg_proc
    where proname = 'find_listings' and pronamespace = 'public'::regnamespace
  loop
    execute 'drop function ' || old;
  end loop;
end $$;
create or replace function public.find_listings(
  only_type text default null,
  search_place text default '',
  from_day date default null,
  to_day date default null,
  guest_count int default 0,
  property_types text[] default null,
  with_amenity text default null,
  without_amenity text default null,
  in_countries text[] default null,
  not_in_countries text[] default '{}',
  own_country text default '',       -- shown first
  near_countries text[] default '{}', -- shown next
  -- The rest is for the trip helper.
  in_places text[] default null,          -- names of cities and countries
  min_bedrooms int default 0,             -- a hotel room counts as one
  bed_kind text default null,             -- 'single' or 'king'. Only hotel rooms say which kind they have
  min_beds int default 0,                 -- how many beds, of that kind when there is one
  max_price int default null,             -- US dollars for one night
  price_nights int default null,          -- with this, both prices are for the whole stay, cleaning included
  amenity_groups jsonb default '[]',      -- [["Pool"], ["Washer", "Laundry"]] means a pool, and a washer or laundry
  word_groups jsonb default '[]',         -- [["quiet", "calm"]] shows places whose text has these words first
  sort_by text default '',                -- 'price', 'rating' or 'value' (a good rating for a fair price)
  min_price int default null              -- US dollars for one night, for "over $150"
)
returns setof public.listings
language plpgsql stable
set search_path = ''
-- Makes a fresh plan for each search, so it can use the indexes above.
set plan_cache_mode = force_custom_plan
as $$
begin
  return query
  select listing.*
  from public.listings as listing
  -- What one night costs. A hotel has several rooms, so we take the cheapest one
  -- that is big enough, free and has the right beds. No such room means no price,
  -- and no result.
  cross join lateral (
    select case listing.type
      when 'home' then listing.price_per_night
      else (
        select min(room.price_per_night)
        from public.rooms as room
        where room.listing_id = listing.id and room.guests >= guest_count
          and room.rooms_left > public.count_taken_rooms(listing.id, room.id, from_day, to_day)
          and (
            bed_kind is null and min_beds = 0
            -- Adds up the numbers in a text such as "1 king bed, 2 single beds".
            or (
              select coalesce(sum(number[1]::int), 0)
              from regexp_matches(room.beds, '(\d+) ' || coalesce(bed_kind, ''), 'g') as number
            ) >= greatest(min_beds, 1)
          )
      )
    end as per_night
  ) as offer
  where (only_type is null or listing.type = only_type)
    -- % and _ have a special meaning in "ilike", so we switch that off.
    and listing.place ilike '%' || regexp_replace(search_place, '([\\%_])', '\\\1', 'g') || '%'
    and (property_types is null or listing.property_type = any (property_types))
    and (with_amenity is null or with_amenity = any (listing.amenities))
    and (without_amenity is null or without_amenity <> all (listing.amenities))
    and (in_countries is null or listing.country = any (in_countries))
    and listing.country <> all (not_in_countries)
    and (in_places is null or listing.city = any (in_places) or listing.country = any (in_places))
    and min_bedrooms <= case listing.type when 'home' then listing.bedrooms else 1 end
    and offer.per_night is not null
    and (
      max_price is null
      or offer.per_night * coalesce(price_nights, 1)
        + case when price_nights is null then 0 else coalesce(listing.cleaning_fee, 0) end <= max_price
    )
    and (
      min_price is null
      or offer.per_night * coalesce(price_nights, 1)
        + case when price_nights is null then 0 else coalesce(listing.cleaning_fee, 0) end >= min_price
    )
    and not exists (
      select from jsonb_array_elements(amenity_groups) as wanted
      where not listing.amenities && array(select jsonb_array_elements_text(wanted))
    )
    and (
      listing.type = 'hotel'
      or listing.guests >= guest_count
      and bed_kind is null and listing.beds >= min_beds
      and not exists (
        select from public.booked_dates as stay
        where stay.listing_id = listing.id
          and from_day < stay.checkout_day and stay.first_night < to_day
      )
    )
  order by
    case sort_by
      when 'price' then offer.per_night
      when 'rating' then -listing.rating
      -- Each place gets a position by rating and one by price. The lowest sum wins.
      when 'value' then rank() over (order by listing.rating desc) + rank() over (order by offer.per_night)
    end,
    -- How many of the wished words the text has. "\m" is the start of a word.
    (
      select count(*)
      from jsonb_array_elements(word_groups) as wish
      where exists (
        select from jsonb_array_elements_text(wish) as word
        where listing.title || ' ' || listing.description
          ~* ('\m' || regexp_replace(word, '([^[:alnum:][:space:]])', '\\\1', 'g'))
      )
    ) desc,
    case
      when listing.country = own_country then 0
      when listing.country = any (near_countries) then 1
      else 2
    end,
    listing.sort_order,
    listing.id;
end;
$$;

-- The closest other places, nearest first.
create or replace function public.nearby_listings(listing_id text)
returns setof public.listings
language sql stable
set search_path = ''
as $$
  select other.*
  from public.listings as this
  join public.listings as other on other.id <> this.id
  cross join lateral (select abs(other.longitude - this.longitude) as across) as step
  where this.id = nearby_listings.listing_id
  -- One step east or west is shorter near the poles, and the world is round.
  order by
    power(least(step.across, 360 - step.across) * cos(radians(this.latitude)), 2)
      + power(other.latitude - this.latitude, 2),
    other.sort_order,
    other.id
$$;

-- Every city we have a place in, for the search bar.
create or replace view public.destinations with (security_invoker = true) as
  select distinct on (city)
    city, country,
    -- "House stays" is only true when a city has nothing else.
    case
      when count(distinct coalesce(property_type, 'Hotel')) = 1 then min(coalesce(property_type, 'Hotel')) || ' stays'
      when bool_or(type = 'home') and bool_or(type = 'hotel') then 'Homes and hotels'
      else 'Homes'
    end as summary
  from public.listings
  group by city, country
  order by city, min(sort_order);

revoke all on public.destinations from public, anon, authenticated;
grant select on public.destinations to anon, authenticated;
revoke all on function public.find_listings, public.nearby_listings, public.count_taken_rooms from public, anon, authenticated;
grant execute on function public.find_listings, public.nearby_listings, public.count_taken_rooms to anon, authenticated;

-- Tells Supabase to notice the new tables right away.
notify pgrst, 'reload schema';
