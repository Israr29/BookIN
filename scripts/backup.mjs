// Saves everything in the database in one file in the folder "backups".
//   npm run backup
import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

import { makeSql, tables } from "./backup-sql.mjs";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
const pageSize = 1000; // Supabase sends at most this many rows at once

async function loadTable(supabase, { name, key }) {
  const rows = [];
  for (;;) {
    let question = supabase.from(name).select("*").range(rows.length, rows.length + pageSize - 1);
    for (const column of key.split(",")) question = question.order(column);
    const { data, error } = await question;
    if (error) throw new Error(`The table "${name}" can't be read (${error.code || "no answer"}). Did you run supabase/security.sql?`);
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

async function loadUsers(supabase) {
  const users = [];
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: pageSize });
    if (error) throw new Error(`The accounts can't be read (${error.code ?? error.status}).`);
    users.push(...data.users);
    if (data.users.length < pageSize) break;
  }
  return users.map((user) => ({
    id: user.id,
    email: user.email,
    name: user.user_metadata.name ?? user.user_metadata.full_name ?? "",
    createdAt: user.created_at,
  }));
}

try {
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are missing in .env.local.");
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Tables that others point to come last. A booking made in between is then complete or
  // missing, but never without its guest.
  const data = {};
  for (const table of tables.toReversed()) data[table.name] = await loadTable(supabase, table);
  const users = await loadUsers(supabase);

  const madeAt = new Date().toISOString().slice(0, 19).replace("T", " ");
  const file = `backups/bookin-${madeAt.replace(" ", "-").replaceAll(":", "")}.sql`;
  mkdirSync("backups", { recursive: true });
  writeFileSync(file, makeSql({ users, data, madeAt: `${madeAt} UTC` }), { flag: "wx" }); // never over an older one

  console.log(`Saved ${file}`);
  console.log(`  accounts: ${users.length}`);
  for (const { name } of tables) console.log(`  ${name}: ${data[name].length}`);
  console.log("Copy this file to a safe, private place, such as a USB stick.");
} catch (error) {
  console.error(`No backup was made. ${error.message}`);
  process.exitCode = 1;
}
