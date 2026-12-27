// Turns the rows of a backup into SQL. Running that SQL puts back every row that is missing
// and leaves the rows that are still there alone.

// In this order, because some tables point to rows in an earlier one.
export const tables = [
  { name: "hosts", key: "id" },
  { name: "listings", key: "id", skip: ["place"] }, // the database fills in "place" itself
  { name: "rooms", key: "listing_id,id" },
  { name: "reviews", key: "id" },
  { name: "discounts", key: "code" },
  { name: "bookings", key: "id" },
  { name: "booked_dates", key: "id" },
  { name: "wishlists", key: "id" },
  { name: "wishlist_items", key: "wishlist_id,listing_id" },
  { name: "personal_details", key: "user_id" },
];

// Two single quotes mean one quote inside a text in SQL.
const quote = (value) => `'${JSON.stringify(value).replaceAll("'", "''")}'`;

function insert(table, rows, columns) {
  const names = columns.map((column) => `"${column}"`).join(", ");
  return `insert into ${table} (${names}) overriding system value
select ${names} from jsonb_populate_recordset(null::${table}, ${quote(rows)}::jsonb)
on conflict do nothing;`;
}

// "users" are { id, email, name, createdAt }. "data" has the rows of every table by name.
export function makeSql({ users, data, madeAt }) {
  const parts = [
    `-- A backup of BookIN from ${madeAt}. It holds emails and bookings, so keep it private.
-- To put it back: run every file in the folder "supabase" first if the tables are gone. Then
-- open SQL Editor > New query in Supabase, paste this file and click Run.
-- Personal details stay locked and need the DETAILS_KEY from .env.local.
begin;`,
  ];
  if (users.length > 0) {
    // Supabase never gives out passwords, so guests who were deleted choose a new one with
    // "Forgot password".
    const rows = users.map(({ id, email, name, createdAt }) => ({
      id,
      instance_id: "00000000-0000-0000-0000-000000000000",
      aud: "authenticated",
      role: "authenticated",
      email,
      raw_user_meta_data: { name },
      raw_app_meta_data: { provider: "email", providers: ["email"] },
      email_confirmed_at: createdAt,
      created_at: createdAt,
      updated_at: createdAt,
      confirmation_token: "",
      recovery_token: "",
      email_change_token_new: "",
      email_change: "",
    }));
    parts.push(insert("auth.users", rows, Object.keys(rows[0])));
  }
  for (const { name, skip = [] } of tables) {
    const rows = data[name] ?? [];
    if (rows.length === 0) continue;
    parts.push(insert(`public.${name}`, rows, Object.keys(rows[0]).filter((column) => !skip.includes(column))));
  }
  parts.push(
    // New rows must not get the number of a row that we just put back.
    `select setval(pg_get_serial_sequence('public.booked_dates', 'id'), (select coalesce(max(id), 0) + 1 from public.booked_dates), false);`,
    "commit;",
  );
  return `${parts.join("\n\n")}\n`;
}
