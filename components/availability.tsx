"use client";

import { TripCalendar } from "@/components/trip-calendar";
import { useBooking } from "@/lib/use-booking";
import type { Listing } from "@/types";

// The calendar in the middle of the page.
export function Availability({ listing }: { listing: Listing }) {
  return <TripCalendar booking={useBooking(listing)} heading="h2" />;
}
