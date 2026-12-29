-- Bookings for BookIN. Run listings.sql first, then run this in Supabase:
-- SQL Editor > New query. Running it again does no harm.

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id text not null references public.listings (id),
  room_id text, -- empty for homes
  first_night date not null,
  checkout_day date not null check (checkout_day > first_night),
  adults int not null check (adults >= 1),
  children int not null check (children >= 0),
  infants int not null check (infants between 0 and 5),
  -- The price at the time of booking, in US dollars. It stays the same when the
  -- listing's price changes later.
  price_per_night int not null,
  cleaning_fee int not null,
  total int not null check (total > 0),
  -- pending: waiting for the payment, expired: never paid
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'expired')),
  safepay_tracker text unique, -- Safepay's id for the payment page
  safepay_charge text, -- and for the payment itself
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  refunded_at timestamptz,
  foreign key (listing_id, room_id) references public.rooms (listing_id, id)
);
-- An earlier version of this file used other names for two columns.
do $$
begin
  if exists (
    select from information_schema.columns
    where table_schema = 'public' and table_name = 'bookings' and column_name = 'stripe_session_id'
  ) then
    alter table public.bookings rename column stripe_session_id to safepay_tracker;
    alter table public.bookings rename column stripe_payment_id to safepay_charge;
  end if;
end;
$$;

-- When the receipt and the cancellation were emailed. Empty means not sent yet.
alter table public.bookings add column if not exists receipt_sent_at timestamptz;
alter table public.bookings add column if not exists cancel_sent_at timestamptz;
-- When our server started to send them. If it stops halfway, another try may start after 10
-- minutes (see lib/send-receipt.ts).
alter table public.bookings add column if not exists receipt_started_at timestamptz;
alter table public.bookings add column if not exists cancel_started_at timestamptz;

-- When the payment was confirmed, and how the place looked when it was booked. Receipts use
-- these, so they stay the same when a home or hotel changes later. Empty for bookings from
-- before these columns.
alter table public.bookings add column if not exists paid_at timestamptz;
alter table public.bookings add column if not exists booked_place jsonb;

-- The discount code a guest used, and how many dollars it took off.
alter table public.bookings add column if not exists discount_code text;
alter table public.bookings add column if not exists discount int not null default 0 check (discount >= 0);

create index if not exists bookings_user_id_idx on public.bookings (user_id, first_night);
create index if not exists bookings_listing_id_idx on public.bookings (listing_id);
create index if not exists bookings_created_at_idx on public.bookings (created_at, id); -- for the daily check

alter table public.booked_dates drop constraint if exists booked_dates_booking_id_fkey;
alter table public.booked_dates add constraint booked_dates_booking_id_fkey
  foreign key (booking_id) references public.bookings (id) on delete cascade;

-- People can see their own bookings and change nothing. If they could, someone
-- could mark a booking as paid without paying. Only our server, with the secret
-- key ("service_role"), may use the functions below.
alter table public.bookings enable row level security;
revoke all on public.bookings from public, anon, authenticated, service_role;
grant select on public.bookings to authenticated, service_role;
grant update (safepay_tracker, refunded_at, receipt_sent_at, cancel_sent_at, receipt_started_at, cancel_started_at)
  on public.bookings to service_role;

drop policy if exists "People see their own bookings" on public.bookings;
create policy "People see their own bookings" on public.bookings
  for select to authenticated using (user_id = (select auth.uid()));

-- Discount codes. Change them in Supabase: Table Editor > discounts.
create table if not exists public.discounts (
  code text primary key check (code ~ '^[A-Z0-9]{3,12}$'), -- capital letters and numbers
  percent int not null check (percent between 1 and 90), -- off the nights, not off the cleaning fee
  is_active boolean not null default true,
  is_shown boolean not null default false, -- the website offers it to everyone before checkout
  ends_on date, -- the last day someone can use it. Empty: no end
  max_uses int check (max_uses > 0), -- by all guests together. Empty: no limit
  created_at timestamptz not null default now()
);
create index if not exists bookings_discount_code_idx on public.bookings (discount_code);
insert into public.discounts (code, percent, is_shown) values ('WINTER25', 25, true) on conflict (code) do nothing;

-- Nobody can read the list of codes. The functions below only give out the code that the
-- website shows to everyone, and answer about one code.
alter table public.discounts enable row level security;
revoke all on public.discounts from public, anon, authenticated, service_role;

-- The discount card on the home and hotel pages: the best code that everyone may see.
create or replace function public.get_offer()
returns table (code text, percent int, ends_on date)
language sql stable security definer
set search_path = ''
as $$
  select offer.code, offer.percent, offer.ends_on
  from public.discounts as offer
  where offer.is_shown and offer.is_active
    and (offer.ends_on is null or offer.ends_on >= (now() at time zone 'utc')::date)
    and (offer.max_uses is null or offer.max_uses > (
      select count(*) from public.bookings
      where discount_code = offer.code and status = 'confirmed'
    ))
  order by offer.percent desc, offer.code
  limit 1;
$$;

-- Says if this guest may use a code. Each guest can use a code once. A cancelled or an
-- unpaid booking gives it back. When a guest starts again for the same place, the website
-- lets go of the first try, so an unpaid booking for "retry_listing" doesn't count.
create or replace function public.check_discount(guest_id uuid, wanted_code text, retry_listing text default null)
returns public.discounts
language plpgsql security definer
set search_path = ''
as $$
declare
  offer public.discounts;
  own_uses int;
  all_uses int;
begin
  -- "for update" makes a second booking with this code wait, so max_uses is never passed.
  select * into offer from public.discounts
  where code = upper(trim(wanted_code)) and is_active
    and (ends_on is null or ends_on >= (now() at time zone 'utc')::date)
  for update;
  if not found then
    raise exception 'no such code' using errcode = 'BK006';
  end if;
  -- Keep the 40 the same as holdMinutes in lib/booking.ts.
  select count(*) filter (where user_id = guest_id), count(*) into own_uses, all_uses
  from public.bookings
  where discount_code = offer.code and (
    status = 'confirmed'
    or status = 'pending' and created_at > now() - interval '40 minutes'
      and (user_id <> guest_id or listing_id is distinct from retry_listing)
  );
  if own_uses > 0 then
    raise exception 'code already used' using errcode = 'BK007';
  end if;
  if all_uses >= offer.max_uses then
    raise exception 'code used up' using errcode = 'BK008';
  end if;
  return offer;
end;
$$;

-- The first day that someone can still check in at a place: today, over there. We only know
-- where the place is on the map, so this uses the sun: 15 degrees are one hour. Clocks can
-- differ from the sun by a few hours, so it allows 3 hours extra. It may let someone book a
-- little late, but it never refuses a day that hasn't ended yet.
create or replace function public.get_first_day(place_longitude double precision, moment timestamptz default now())
returns date
language sql immutable
set search_path = ''
as $$
  select ((moment at time zone 'utc') + (place_longitude / 15 - 3) * interval '1 hour')::date;
$$;

-- Checks everything, works out the price and holds the dates while the guest pays.
-- An earlier version had no "wanted_code".
drop function if exists public.create_booking(uuid, text, text, date, date, int, int, int);
create or replace function public.create_booking(
  guest_id uuid,
  wanted_listing text,
  wanted_room text,
  from_day date,
  to_day date,
  adult_count int,
  child_count int,
  infant_count int,
  wanted_code text default null
)
returns public.bookings
language plpgsql security definer
set search_path = ''
as $$
declare
  place public.listings;
  room public.rooms;
  booking public.bookings;
  offer public.discounts;
  today date;
begin
  -- One booking at a time for each guest. Without this, many tries in the same second
  -- could pass the limit of 3 below.
  perform pg_advisory_xact_lock(hashtextextended(guest_id::text, 0));
  -- "for update" makes a second guest wait here until the first one is done.
  select * into place from public.listings where id = wanted_listing for update;
  if not found then
    raise exception 'no such place' using errcode = 'BK001';
  end if;
  today := public.get_first_day(place.longitude);
  if from_day is null or to_day is null or from_day < today or to_day <= from_day
    or to_day - from_day > 90 or from_day > today + 731 then
    raise exception 'wrong dates' using errcode = 'BK002';
  end if;

  -- Lets go of holds that ran out.
  with gone as (
    delete from public.booked_dates
    where listing_id = place.id and held_until <= now()
    returning booking_id
  )
  update public.bookings set status = 'expired'
  where id in (select booking_id from gone) and status = 'pending';

  if place.type = 'hotel' then
    select * into room from public.rooms where listing_id = place.id and id = wanted_room;
    if not found then
      raise exception 'no such room' using errcode = 'BK001';
    end if;
    if room.rooms_left <= public.count_taken_rooms(place.id, room.id, from_day, to_day) then
      raise exception 'taken' using errcode = 'BK003';
    end if;
  elsif exists (
    select from public.booked_dates
    where listing_id = place.id and from_day < checkout_day and first_night < to_day
  ) then
    raise exception 'taken' using errcode = 'BK003';
  end if;

  if adult_count + child_count > coalesce(room.guests, place.guests) then
    raise exception 'too many guests' using errcode = 'BK004';
  end if;

  -- So one guest can't block many places without paying.
  if (
    select count(*) from public.booked_dates as stay
    join public.bookings as open_booking on open_booking.id = stay.booking_id
    where open_booking.user_id = guest_id and open_booking.status = 'pending' and stay.held_until > now()
  ) >= 3 then
    raise exception 'too many unpaid bookings' using errcode = 'BK009';
  end if;

  if wanted_code is not null then
    offer := public.check_discount(guest_id, wanted_code);
  end if;

  insert into public.bookings (
    user_id, listing_id, room_id, first_night, checkout_day, adults, children, infants,
    price_per_night, cleaning_fee, discount_code, discount, total, booked_place
  )
  select
    guest_id, place.id, room.id, from_day, to_day, adult_count, child_count, infant_count,
    night, cleaning, offer.code, off, night * nights - off + cleaning,
    jsonb_build_object(
      'type', place.type, 'title', place.title, 'city', place.city, 'country', place.country,
      'propertyType', place.property_type, 'photo', place.photos -> 0, 'room', room.name
    )
  from (
    select coalesce(room.price_per_night, place.price_per_night) as night,
      coalesce(place.cleaning_fee, 0) as cleaning, to_day - from_day as nights
  ) as price,
  -- Rounded to whole dollars, the same as getDiscount in lib/booking.ts.
  lateral (select (night * nights * coalesce(offer.percent, 0) + 50) / 100 as off) as saving
  returning * into booking;

  -- Keep the 40 the same as holdMinutes in lib/booking.ts.
  insert into public.booked_dates (listing_id, room_id, first_night, checkout_day, booking_id, held_until)
  values (place.id, room.id, from_day, to_day, booking.id, now() + interval '40 minutes');
  return booking;
end;
$$;

-- Runs after Safepay says the guest paid. It is safe to run more than once. If
-- the dates are gone (a very late payment), the booking becomes "cancelled" and
-- the website gives the money back.
drop function if exists public.confirm_booking(uuid, text);
create function public.confirm_booking(paid_booking uuid, charge_id text)
returns public.bookings
language plpgsql security definer
set search_path = ''
as $$
declare
  booking public.bookings;
  is_held boolean;
begin
  perform from public.listings
  where id = (select listing_id from public.bookings where id = paid_booking) for update;
  select * into booking from public.bookings where id = paid_booking for update;
  if not found or booking.status in ('confirmed', 'cancelled') then
    return booking;
  end if;

  update public.booked_dates set held_until = null where booking_id = booking.id;
  is_held := found;
  if not is_held then
    delete from public.booked_dates where listing_id = booking.listing_id and held_until <= now();
    if booking.room_id is null then
      is_held := not exists (
        select from public.booked_dates
        where listing_id = booking.listing_id
          and booking.first_night < checkout_day and first_night < booking.checkout_day
      );
    else
      select rooms_left > public.count_taken_rooms(
        booking.listing_id, booking.room_id, booking.first_night, booking.checkout_day
      ) into is_held
      from public.rooms where listing_id = booking.listing_id and id = booking.room_id;
    end if;
    if is_held then
      insert into public.booked_dates (listing_id, room_id, first_night, checkout_day, booking_id)
      values (booking.listing_id, booking.room_id, booking.first_night, booking.checkout_day, booking.id);
    end if;
  end if;

  update public.bookings
  set
    status = case when is_held then 'confirmed' else 'cancelled' end,
    cancelled_at = case when is_held then null else now() end,
    safepay_charge = charge_id,
    paid_at = now()
  where id = booking.id
  returning * into booking;
  return booking;
end;
$$;

-- Lets go of the dates when the guest didn't pay.
create or replace function public.release_booking(unpaid_booking uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.bookings set status = 'expired' where id = unpaid_booking and status = 'pending';
  if found then
    delete from public.booked_dates where booking_id = unpaid_booking;
  end if;
end;
$$;

-- Cancels a paid booking up to 5 days before check-in. Keep the 5 the same as
-- daysToCancel in lib/booking.ts. The website then gives the money back.
create or replace function public.cancel_booking(guest_id uuid, unwanted_booking uuid)
returns public.bookings
language plpgsql security definer
set search_path = ''
as $$
declare
  booking public.bookings;
begin
  update public.bookings
  set status = 'cancelled', cancelled_at = now()
  where id = unwanted_booking and user_id = guest_id and status = 'confirmed'
    and first_night - 5 >= (now() at time zone 'utc')::date
  returning * into booking;
  if not found then
    raise exception 'too late' using errcode = 'BK005';
  end if;
  delete from public.booked_dates where booking_id = booking.id;
  return booking;
end;
$$;

revoke all on function public.get_first_day, public.check_discount, public.create_booking, public.confirm_booking, public.release_booking, public.cancel_booking
  from public, anon, authenticated;
grant execute on function public.get_first_day, public.check_discount, public.create_booking, public.confirm_booking, public.release_booking, public.cancel_booking
  to service_role;

revoke all on function public.get_offer from public;
grant execute on function public.get_offer to anon, authenticated, service_role;

notify pgrst, 'reload schema';
