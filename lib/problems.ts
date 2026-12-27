import "server-only";

import { after } from "next/server";

import { hidePrivate } from "@/lib/hide-private";
import { adminDatabase } from "@/lib/supabase";

// Writes down what went wrong, in the server's log and in the table "problems" in
// Supabase. Vercel's free plan deletes its log after an hour, and the table keeps a problem
// for 30 days.

const mostPerMinute = 20; // so one broken page can't fill the table
let minute = 0;
let saved = 0;

// "place" says what we were doing. Never put anything about a guest in it.
export function reportProblem(place: string, error?: unknown) {
  const reason = hidePrivate(error);
  console.error(`${place}: ${reason}`);

  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) [minute, saved] = [now, 0];
  if (!adminDatabase || saved++ >= mostPerMinute) return;
  const database = adminDatabase;
  const save = async () => {
    const { error } = await database.from("problems").insert({ place: place.slice(0, 200), reason });
    if (error) console.error("Could not save a problem:", error.code || "no answer");
  };
  try {
    after(save); // the guest doesn't wait for this
  } catch {
    void save(); // there is no page to wait for
  }
}
