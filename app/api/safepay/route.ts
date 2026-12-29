import { revalidateTag } from "next/cache";

import { readMessage } from "@/lib/payments";
import { datesTag } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { readText } from "@/lib/read-text";
import { findTripByTracker, updateTrip } from "@/lib/trips";

const maxSize = 100_000; // bytes

// Safepay calls this address after a payment, even when the guest closed the
// browser. It needs a public website, so it only starts working once the site
// is online. On your own computer the trip page asks Safepay instead.
export async function POST(request: Request) {
  // Safepay's messages are small, so we don't read anything big.
  const text = await readText(request, maxSize);
  if (text === null) return new Response("Too big", { status: 413 });
  const tracker = readMessage(text, request.headers.get("x-sfpy-signature") ?? "");
  if (!tracker) return new Response("Wrong signature", { status: 400 });

  try {
    const trip = await findTripByTracker(tracker);
    if (trip) {
      // The message only says which payment to look at. updateTrip asks Safepay
      // for the result, so a faked message could never mark a trip as paid.
      await updateTrip(trip);
      revalidateTag(datesTag, { expire: 0 });
    }
  } catch (error) {
    reportProblem("Could not handle a message from Safepay", error);
    return new Response("Try again later", { status: 500 }); // Safepay sends it again
  }
  return new Response("OK");
}
