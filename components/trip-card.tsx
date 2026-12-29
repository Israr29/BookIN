import Image from "next/image";
import Link from "next/link";

import { getPhotoUrl } from "@/lib/listings";
import { getBookedPlace } from "@/lib/receipt";
import { emptySearch, formatDates } from "@/lib/search";
import type { Listing, Trip } from "@/types";

const labels: Partial<Record<Trip["status"], string>> = {
  pending: "Payment not finished",
  cancelled: "Cancelled",
};

export function TripCard({ trip, listing }: { trip: Trip; listing: Listing }) {
  const label = trip.isUnsure && trip.status !== "cancelled" ? "Checking your payment" : labels[trip.status];
  const booked = getBookedPlace(trip, listing);
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="flex items-center gap-4 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-28">
        <Image src={getPhotoUrl(booked.photo)} alt="" fill sizes="112px" className="object-cover" />
      </span>
      <span className="min-w-0">
        <span className="block text-lg font-semibold">{booked.city}</span>
        <span className="block truncate">{booked.place}</span>
        <span className="block text-sm text-muted-foreground">
          {formatDates({ ...emptySearch, ...trip })}
        </span>
        {label && <span className="mt-1 block text-sm font-medium">{label}</span>}
      </span>
    </Link>
  );
}
