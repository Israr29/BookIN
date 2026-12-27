import { timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";

import { datesTag } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { checkOpenTrips, getAdmin, isCheckoutReady } from "@/lib/trips";

// Vercel opens this address once a day (see vercel.json). It finishes bookings of guests who
// paid and never came back, sends refunds that had to wait, and removes old rows. The visit
// also keeps a free Supabase project awake.

const secret = process.env.CRON_SECRET ?? "";

export const maxDuration = 300; // seconds

// Vercel sends our secret along, so nobody else can start this.
function isVercel(request: Request) {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return secret.length >= 16 && given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!isVercel(request)) return new Response("Not allowed", { status: 401 });
  if (!isCheckoutReady) return new Response("Payments aren't set up yet", { status: 503 });
  try {
    const result = await checkOpenTrips();
    if (result.changed > 0) revalidateTag(datesTag, { expire: 0 });
    const { error } = await getAdmin().rpc("clean_up");
    if (error) reportProblem("Could not remove old rows", error);
    return Response.json(result);
  } catch (error) {
    reportProblem("The daily check stopped", error);
    return new Response("Something went wrong", { status: 500 });
  }
}
