// Runs the real files in supabase/ in a small database that lives only during this test, so
// your own Supabase project is never touched. Run with: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, beforeEach, test } from "node:test";

import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

import { makeSql, tables } from "../scripts/backup-sql.mjs";

const sam = "00000000-0000-4000-8000-000000000001";
const mia = "00000000-0000-4000-8000-000000000002";
const home = "test-home";
const hotel = "test-hotel";

// The parts of Supabase that our files need.
const supabaseParts = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema extensions; create schema auth;
  grant usage on schema auth, extensions to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key, instance_id uuid, aud text, role text, email text,
    raw_user_meta_data jsonb, raw_app_meta_data jsonb, email_confirmed_at timestamptz,
    created_at timestamptz, updated_at timestamptz, confirmation_token text, recovery_token text,
    email_change_token_new text, email_change text
  );
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.guest', true), '')::uuid $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`;

async function makeDatabase() {
  const database = await PGlite.create({ extensions: { btree_gist, pg_trgm } });
  await database.exec(supabaseParts);
  for (const name of ["wishlists", "details", "listings", "bookings", "security"]) {
    await database.exec(readFileSync(new URL(`../supabase/${name}.sql`, import.meta.url), "utf8"));
  }
  return database;
}

let db;
before(async () => {
  db = await makeDatabase();
  await db.exec(`
    insert into auth.users (id, email) values ('${sam}', 'sam@example.com'), ('${mia}', 'mia@example.com');
    insert into hosts values ('host', 'Ann O''Neil', 2020, 'Hello');
    insert into listings (id, type, title, city, country, latitude, longitude, description, amenities, photos, scores,
      host_id, rating, property_type, guests, bedrooms, beds, bathrooms, price_per_night, cleaning_fee)
    select 'test-home' || case when n = 1 then '' else '-' || n end, 'home', 'A home', 'Oslo', 'Norway', 60, 11, 'Quiet',
      '{Wifi,Pool}', '[{"id": "photo"}]', '{}', 'host', 4.5, 'Cabin', 4, 2, 2, 1, 100, 30 from generate_series(1, 5) as n;
    insert into listings (id, type, title, city, country, latitude, longitude, description, photos, scores, host_id, rating)
      values ('${hotel}', 'hotel', 'A hotel', 'Oslo', 'Norway', 60, 11, 'Central', '[]', '{}', 'host', 4);
    insert into rooms values ('${hotel}', 'double', 'Double', '1 king bed', 2, 80, 2, 0);
  `);
});
beforeEach(() => db.exec("reset role; delete from bookings; delete from tries;"));

// Runs a question as a visitor ("anon"), a guest or our own server ("service_role").
async function as(role, question, values = []) {
  const [name, user] = role.length === 36 ? ["authenticated", role] : [role, ""];
  await db.exec(`set role ${name}; set request.guest = '${user}';`);
  try {
    return (await db.query(question, values)).rows;
  } finally {
    await db.exec("reset role");
  }
}

const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

async function book(guest, { place = home, room = null, from = 30, to = 33, adults = 2, code = null } = {}) {
  const values = [guest, place, room, day(from), day(to), adults, code];
  return (await as("service_role", "select * from create_booking($1, $2, $3, $4, $5, $6, 0, 0, $7)", values))[0];
}
const confirm = async (id) => (await as("service_role", "select * from confirm_booking($1, 'charge')", [id]))[0];
const cancel = async (guest, id) => (await as("service_role", "select * from cancel_booking($1, $2)", [guest, id]))[0];
const refuses = (promise, code) => assert.rejects(promise, { code });

test("running every file again changes nothing", async () => {
  await db.exec("update discounts set percent = 40");
  for (const name of ["wishlists", "details", "listings", "bookings", "security"]) {
    await db.exec(readFileSync(new URL(`../supabase/${name}.sql`, import.meta.url), "utf8"));
  }
  assert.equal((await db.query("select percent from discounts")).rows[0].percent, 40);
  await db.exec("update discounts set percent = 25");
});

test("two guests can't book the same nights in a home", async () => {
  await book(sam);
  await refuses(book(mia, { from: 32, to: 35 }), "BK003");
  await book(mia, { from: 33, to: 35 }); // the checkout day is free again
});

test("the database refuses overlapping nights, even without our own check", async () => {
  await book(sam);
  await refuses(
    db.query("insert into booked_dates (listing_id, first_night, checkout_day) values ($1, $2, $3)", [home, day(31), day(32)]),
    "23P01",
  );
});

test("a hotel sells as many rooms as it has", async () => {
  await book(sam, { place: hotel, room: "double" });
  await book(mia, { place: hotel, room: "double" });
  await refuses(book(mia, { place: hotel, room: "double" }), "BK003");
});

test("the busiest night of a stay is counted right, and a very long stay is no trouble", async () => {
  const stays = [[10, 14], [12, 13], [13, 20], [19, 21], [20, 22]];
  for (const [from, to] of stays) {
    await db.query("insert into booked_dates (listing_id, room_id, first_night, checkout_day) values ($1, 'double', $2, $3)", [hotel, day(from), day(to)]);
  }
  const count = async (from, to) =>
    (await as("anon", "select count_taken_rooms($1, 'double', $2, $3) as taken", [hotel, from, to]))[0].taken;
  for (let from = 8; from < 23; from++) {
    for (let to = from + 1; to < 24; to++) {
      const nights = Array.from({ length: to - from }, (_, index) => from + index);
      const busiest = Math.max(...nights.map((night) => stays.filter((stay) => stay[0] <= night && night < stay[1]).length));
      assert.equal(await count(day(from), day(to)), busiest, `${from} to ${to}`);
    }
  }
  assert.equal(await count(null, null), 0);
  const start = Date.now();
  assert.equal(await count("1970-01-02", "9999-12-31"), 2);
  assert.ok(Date.now() - start < 500);
  await db.query("delete from booked_dates where listing_id = $1", [hotel]);
});

test("a booking waits for the payment, and the database works out the price", async () => {
  const booking = await book(sam);
  assert.equal(booking.status, "pending");
  assert.equal(booking.total, 330); // 3 nights of $100, and $30 for cleaning
  assert.equal((await confirm(booking.id)).status, "confirmed");
  assert.equal((await confirm(booking.id)).status, "confirmed"); // twice does no harm
});

test("wrong dates and too many guests are refused", async () => {
  await refuses(book(sam, { from: -5, to: 2 }), "BK002");
  await refuses(book(sam, { from: 30, to: 30 }), "BK002");
  await refuses(book(sam, { from: 30, to: 130 }), "BK002");
  await refuses(book(sam, { adults: 5 }), "BK004");
  await refuses(book(sam, { place: "nothing-here" }), "BK001");
});

test("a guest can hold at most 3 places without paying", async () => {
  const first = await book(sam);
  await book(sam, { place: "test-home-2" });
  await book(sam, { place: "test-home-3" });
  await refuses(book(sam, { place: "test-home-4" }), "BK009");
  await book(mia, { place: "test-home-4" }); // other guests don't notice
  await confirm(first.id);
  await book(sam, { place: "test-home-5" }); // paying makes room for the next one
});

test("dates are free again when the time to pay is over", async () => {
  const late = await book(sam);
  await db.query("update booked_dates set held_until = now() - interval '1 minute' where booking_id = $1", [late.id]);
  const next = await book(mia);
  // Sam pays anyway. The dates are gone, so the website gives the money back.
  assert.equal((await confirm(late.id)).status, "cancelled");
  assert.equal((await confirm(next.id)).status, "confirmed");
});

test("a late payment still counts when nobody took the dates", async () => {
  const late = await book(sam);
  await as("service_role", "select release_booking($1)", [late.id]);
  assert.equal((await confirm(late.id)).status, "confirmed");
  await refuses(book(mia), "BK003");
});

test("a booking keeps when it was paid and how the place looked", async () => {
  const booking = await book(sam);
  assert.equal(booking.paid_at, null);
  assert.deepEqual(booking.booked_place, {
    type: "home", title: "A home", city: "Oslo", country: "Norway", propertyType: "Cabin", photo: { id: "photo" }, room: null,
  });
  await db.exec(`update listings set title = 'New name' where id = '${home}'`);
  const paid = await confirm(booking.id);
  assert.ok(paid.paid_at instanceof Date);
  const again = await confirm(booking.id); // Safepay can tell us twice
  assert.deepEqual([again.paid_at, again.booked_place.title], [paid.paid_at, "A home"]);
  await db.exec(`update listings set title = 'A home' where id = '${home}'`);
  assert.equal((await book(mia, { place: hotel, room: "double" })).booked_place.room, "Double");
  // Our server may write down when it sends an email, but never these two.
  await as("service_role", "update bookings set receipt_started_at = now() where id = $1", [booking.id]);
  await refuses(as("service_role", "update bookings set paid_at = now()"), "42501");
  await refuses(as("service_role", "update bookings set booked_place = null"), "42501");
});

test("the first day to check in is today at the place", async () => {
  const firstDay = async (longitude, moment) =>
    (await as("service_role", "select get_first_day($1, $2)::text as day", [longitude, moment]))[0].day;
  assert.equal(await firstDay(73, "2027-01-10T12:00:00Z"), "2027-01-10"); // Naran, afternoon
  assert.equal(await firstDay(73, "2027-01-10T21:00:00Z"), "2027-01-10"); // 2 at night there: the day before may still count
  assert.equal(await firstDay(73, "2027-01-10T23:00:00Z"), "2027-01-11");
  assert.equal(await firstDay(-116, "2027-01-11T05:00:00Z"), "2027-01-10"); // Canada, still the evening before
  assert.equal(await firstDay(151, "2027-01-10T18:00:00Z"), "2027-01-11"); // Sydney is a day ahead of London
  await refuses(book(sam, { from: -2, to: 2 }), "BK002");
});

test("a lowest price works for a night and for a whole stay", async () => {
  const find = async (filters) => {
    const names = Object.keys(filters).map((name, index) => `${name} => $${index + 1}`);
    const rows = await as("anon", `select id from find_listings(${names.join(", ")})`, Object.values(filters));
    return rows.map((row) => row.id);
  };
  assert.equal((await find({})).length, 6);
  assert.deepEqual(await find({ max_price: 90 }), [hotel]); // 80 a night
  assert.equal((await find({ min_price: 81 })).length, 5); // the homes, 100 a night
  assert.deepEqual(await find({ min_price: 81, max_price: 99 }), []);
  assert.equal((await find({ min_price: 230, price_nights: 2 })).length, 5); // 2 nights and 30 for cleaning
  assert.equal((await find({ min_price: 231, price_nights: 2 })).length, 0);
});

test("only the guest can cancel, until 5 days before check-in", async () => {
  const booking = await book(sam);
  await confirm(booking.id);
  await refuses(cancel(mia, booking.id), "BK005");
  assert.equal((await cancel(sam, booking.id)).status, "cancelled");
  await book(mia); // the dates are free again

  const soon = await book(sam, { from: 3, to: 5 });
  await confirm(soon.id);
  await refuses(cancel(sam, soon.id), "BK005");
});

test("each guest can use a discount code once", async () => {
  const booking = await book(sam, { code: "WINTER25" });
  assert.equal(booking.discount, 75);
  assert.equal(booking.total, 255);
  await refuses(book(sam, { place: "test-home-2", code: "winter25" }), "BK007");
  await refuses(book(mia, { place: "test-home-2", code: "FAKE99" }), "BK006");
  await book(mia, { place: "test-home-2", code: "WINTER25" });
});

test("guests only see their own trips and can't change them", async () => {
  const booking = await book(sam);
  assert.equal((await as(sam, "select * from bookings")).length, 1);
  assert.equal((await as(mia, "select * from bookings")).length, 0);
  await refuses(as("anon", "select * from bookings"), "42501");
  await refuses(as(sam, "update bookings set status = 'confirmed'"), "42501");
  await refuses(as(sam, "select confirm_booking($1, 'x')", [booking.id]), "42501");
  await refuses(as(sam, "select create_booking($1, $2, null, $3, $4, 1, 0, 0)", [sam, home, day(50), day(51)]), "42501");
});

test("wishlists and personal details belong to one person", async () => {
  await as(sam, "insert into wishlists (name) values ('Summer')");
  assert.equal((await as(mia, "select * from wishlists")).length, 0);
  await refuses(as(mia, "insert into wishlists (name, user_id) values ('x', $1)", [sam]), "42501");
  await refuses(as(sam, "insert into personal_details (phone) values ('+923001234567')"), "23514"); // not locked
  await db.exec("delete from wishlists");
});

test("visitors can read the places but nothing private", async () => {
  await book(sam);
  assert.equal((await as("anon", "select * from find_listings(search_place => 'oslo')")).length, 6);
  assert.equal((await as("anon", "select first_night from booked_dates")).length, 1);
  await refuses(as("anon", "select booking_id from booked_dates"), "42501");
  await refuses(as("anon", "update listings set price_per_night = 1"), "42501");
  for (const table of ["discounts", "tries", "problems", "personal_details"]) {
    await refuses(as("anon", `select * from ${table}`), "42501");
    if (table !== "personal_details") await refuses(as(sam, `select * from ${table}`), "42501");
  }
});

test("SQL that someone types in the search is only text", async () => {
  const typed = "'; drop table bookings; --";
  assert.equal((await as("anon", "select * from find_listings(search_place => $1)", [typed])).length, 0);
  assert.equal((await as("anon", "select * from find_listings(search_place => '%')")).length, 0);
  assert.equal((await db.query("select count(*)::int as count from bookings")).rows[0].count, 0);
});

test("tries are counted until the time is over", async () => {
  const count = async (...limits) =>
    (await as("service_role", "select count_tries($1) as ok", [JSON.stringify(limits)]))[0].ok;
  const small = { key: "small", max: 2, minutes: 15 };
  assert.deepEqual([await count(small), await count(small), await count(small)], [true, true, false]);
  assert.equal(await count({ key: "other", max: 5, minutes: 15 }), true);
  assert.equal(await count({ key: "other", max: 5, minutes: 15 }, small), false); // one is used up
  await db.exec("update tries set ends_at = now() - interval '1 second'");
  assert.equal(await count(small), true);
  await as("service_role", "select forget_tries('small')");
  assert.deepEqual([await count(small), await count(small)], [true, true]);
  await refuses(as("anon", "select count_tries('[]')"), "42501");
});

test("old tries and problems are removed", async () => {
  await db.exec(`
    insert into tries values ('old', 1, now() - interval '1 hour'), ('new', 1, now() + interval '1 hour');
    insert into problems (place, reason, created_at) values ('a', 'old', now() - interval '31 days'), ('a', 'new', now());
  `);
  await as("service_role", "select clean_up()");
  assert.deepEqual((await db.query("select key from tries")).rows, [{ key: "new" }]);
  assert.deepEqual((await db.query("select reason from problems")).rows, [{ reason: "new" }]);
});

test("a backup puts everything back in an empty database", async () => {
  const booking = await book(sam, { code: "WINTER25" });
  await confirm(booking.id);
  await as(mia, "insert into wishlists (name) values ('Mia''s \"best\" places')");
  await db.exec(`insert into wishlist_items (wishlist_id, listing_id) select id, '${home}' from wishlists`);

  const load = async (database) => {
    const data = {};
    for (const { name, key } of tables) {
      // As JSON, the same way that Supabase sends it.
      const sorted = `select to_jsonb(row) as row from (select * from ${name} order by ${key}) as row`;
      data[name] = (await database.query(sorted)).rows.map((item) => item.row);
    }
    return data;
  };
  const users = [sam, mia].map((id) => ({ id, email: `${id}@example.com`, name: "O'Neil", createdAt: "2026-01-01T00:00:00Z" }));
  const data = await load(db);
  const sql = makeSql({ users, data, madeAt: "today" });

  const empty = await makeDatabase();
  await empty.exec("delete from discounts");
  await empty.exec(sql);
  assert.deepEqual(await load(empty), data);
  await empty.exec(sql); // a second time does no harm
  assert.deepEqual(await load(empty), data);
  // The next booking gets a new number.
  await empty.query("select create_booking($1, $2, null, $3, $4, 1, 0, 0)", [mia, home, day(60), day(62)]);
  await empty.close();
});
