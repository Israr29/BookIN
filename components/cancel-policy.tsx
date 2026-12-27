"use client";

import { formatDay } from "@/lib/search";
import { useBooking } from "@/lib/use-booking";
import type { Listing } from "@/types";

export function CancelPolicy({ listing }: { listing: Listing }) {
  const { trip, today, dateProblem, cancelDay } = useBooking(listing);
  let text = "Free up to 5 days before check-in. Add your dates to see the exact day.";
  if (trip.from && today && !dateProblem) {
    text = cancelDay
      ? `Free until ${formatDay(cancelDay)}, which is 5 days before check-in.`
      : "Your check-in is less than 5 days away, so free cancellation is over.";
  }
  return <p className="mt-1 text-sm text-muted-foreground">{text}</p>;
}
