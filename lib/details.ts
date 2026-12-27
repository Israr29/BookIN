import "server-only";

import { isKeyReady, isOutdated, lock, unlock } from "@/lib/encryption";
import { reportProblem } from "@/lib/problems";
import { getSession } from "@/lib/session";
import type { Details } from "@/types";

// The name of each detail in our code, and its column in the database.
const columns = {
  phone: "phone",
  birthDate: "birth_date",
  address: "address",
  emergencyContact: "emergency_contact",
  privateEmail: "private_email",
} as const satisfies Record<keyof Details, string>;

type Row = Partial<Record<(typeof columns)[keyof Details], string | null>>;

const names = Object.keys(columns) as (keyof Details)[];

// Loads and unlocks the details of the person who is logged in, never of
// anyone else. Returns null when that isn't possible, which isn't the same as empty.
export async function getDetails(): Promise<Details | null> {
  const session = await getSession();
  if (!session || !isKeyReady) return null;
  const { supabase, user } = session;

  const { data, error } = await supabase
    .from("personal_details")
    .select("phone, birth_date, address, emergency_contact, private_email")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    reportProblem("Could not load personal details", error);
    return null;
  }
  const row: Row = data ?? {};

  const details: Details = {};
  try {
    for (const name of names) {
      const value = row[columns[name]];
      if (value) details[name] = JSON.parse(unlock(value, `${user.id}:${name}`));
    }
  } catch {
    // Never print the value or the error itself.
    reportProblem("Could not unlock personal details", "A key is missing or a value was changed.");
    return null;
  }

  // After the key was changed, lock old values again with the new key.
  await Promise.all(
    names.map(async (name) => {
      const old = row[columns[name]];
      if (!old || !isOutdated(old)) return;
      const update: Row = { [columns[name]]: lock(JSON.stringify(details[name]), `${user.id}:${name}`) };
      // The last filter skips it if the person saved something new meanwhile.
      const { error } = await supabase
        .from("personal_details")
        .update(update)
        .eq("user_id", user.id)
        .eq(columns[name], old);
      if (error) reportProblem("Could not lock a personal detail again", { code: error.code });
    }),
  );
  return details;
}

// Saves one detail, or removes it when the value is null.
export async function saveDetail<Name extends keyof Details>(name: Name, value: Details[Name] | null) {
  const session = await getSession();
  if (!session || !isKeyReady) return false;
  const { supabase, user } = session;

  const row: Row = {
    [columns[name]]: value === null ? null : lock(JSON.stringify(value), `${user.id}:${name}`),
  };
  const { error } = await supabase.from("personal_details").upsert(row);
  if (error) reportProblem("Could not save a personal detail", { code: error.code });
  return !error;
}
