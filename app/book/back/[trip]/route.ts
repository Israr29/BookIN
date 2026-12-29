import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { getCheckoutUrl } from "@/lib/listings";
import { datesTag } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { emptySearch, getTripQuery } from "@/lib/search";
import { dropTrip, getTrip } from "@/lib/trips";

// Safepay sends guests here when they cancel on the payment page. We let go of
// the dates and show the checkout page again.
export async function GET(_: Request, { params }: RouteContext<"/book/back/[trip]">) {
  const trip = await getTrip((await params).trip);
  if (!trip) redirect("/trips");
  if (trip.status === "confirmed" || trip.status === "cancelled") redirect(`/trips/${trip.id}`);

  let current = trip;
  let left = trip.isUnsure ? "unsure" : "yes"; // "yes" when Safepay says that nothing was paid
  if (trip.status === "pending") {
    // If Safepay is away, the hold ends by itself after 40 minutes.
    try {
      current = await dropTrip(trip);
    } catch (error) {
      reportProblem("Could not check a payment that a guest left", error);
      left = "unsure";
    }
    revalidateTag(datesTag, { expire: 0 });
  }
  if (current.status === "confirmed") redirect(`/trips/${trip.id}`);
  const url = getCheckoutUrl(trip.listingId, getTripQuery({ ...emptySearch, ...trip }), trip.roomId);
  redirect(`${url}${trip.discountCode ? `&code=${trip.discountCode}` : ""}&left=${left}`);
}
