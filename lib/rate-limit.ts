import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { reportProblem } from "@/lib/problems";
import { adminDatabase } from "@/lib/supabase";

// Slows down people who try something too often, such as guessing passwords. The website
// can run on several servers, so they count together in the database
// (supabase/security.sql). Each server also counts in its own memory. That stops the
// worst visitors without asking the database, and keeps working when the database is away.

type Entry = { count: number; endsAt: number };

const store = globalThis as typeof globalThis & { bookinLimits?: Map<string, Entry> };
const entries = (store.bookinLimits ??= new Map());
const maxEntries = 20_000;

export type Limit = { name: string; who: string; max: number; minutes: number };

// Hashed, so nobody can read emails and IP addresses in the memory or the database.
function getKey({ name, who }: Limit) {
  return createHash("sha256").update(`${name}:${who.toLowerCase()}`).digest("base64url");
}

// Counts one try for every limit. Returns false when any of them is used up.
export async function isAllowed(...limits: Limit[]) {
  if (!countHere(limits)) return false;
  if (!adminDatabase) return true;
  const { data, error } = await adminDatabase.rpc("count_tries", {
    limits: limits.map((limit) => ({ key: getKey(limit), max: limit.max, minutes: limit.minutes })),
  });
  if (error) {
    // This server's own count still protects us, so visitors can go on.
    reportProblem("Could not count tries in the database", error);
    return true;
  }
  return data === true;
}

export async function forgetTries(limit: Limit) {
  entries.delete(getKey(limit));
  await adminDatabase?.rpc("forget_tries", { old_key: getKey(limit) });
}

function countHere(limits: Limit[]) {
  const now = Date.now();
  if (entries.size > maxEntries) {
    for (const [key, entry] of entries) if (entry.endsAt <= now) entries.delete(key);
    // Still too full, so forget the oldest ones instead of filling the memory.
    for (const key of entries.keys()) {
      if (entries.size <= maxEntries) break;
      entries.delete(key);
    }
  }

  let allowed = true;
  for (const limit of limits) {
    const key = getKey(limit);
    let entry = entries.get(key);
    if (!entry || entry.endsAt <= now) {
      entry = { count: 0, endsAt: now + limit.minutes * 60_000 };
      entries.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > limit.max) allowed = false;
  }
  return allowed;
}

// The visitor's IP address. Vercel's own header can't be faked. Elsewhere it
// can be, so important limits must also count per email or per person.
export async function getIp() {
  const list = await headers();
  const address = process.env.VERCEL ? list.get("x-vercel-forwarded-for") : list.get("x-forwarded-for");
  return address?.split(",").at(-1)?.trim() || "unknown";
}
