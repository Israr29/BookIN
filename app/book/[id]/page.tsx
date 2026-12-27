import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Checkout } from "@/components/checkout";
import { getAccount } from "@/lib/account";
import { getOffer } from "@/lib/offers";
import { isListingId, loadPlacesById } from "@/lib/places";
import { getUnpaidTrips, isCheckoutReady } from "@/lib/trips";
import type { Listing, Trip } from "@/types";

export const metadata: Metadata = { title: "Confirm and pay | BookIN", robots: { index: false } };

type Props = PageProps<"/book/[id]">;

export default function CheckoutPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-[68rem] px-5 pt-6 pb-16 md:px-6 md:pt-10 lg:px-12">
      <Suspense fallback={<div role="status" aria-label="Loading" className="h-96 animate-pulse rounded-3xl bg-muted" />}>
        <PlaceCheckout params={params} />
      </Suspense>
    </main>
  );
}

async function PlaceCheckout({ params }: Pick<Props, "params">) {
  const [{ id }, { user }] = await Promise.all([params, getAccount()]);
  const [[listing], offer] = await Promise.all([isListingId(id) ? loadPlacesById([id]) : [], getOffer()]);
  if (!listing) notFound();

  // The guest's own unfinished payment doesn't count as "taken".
  const place = withoutTrips(listing, user ? await getUnpaidTrips(listing.id) : []);
  return <Checkout listing={place} offer={offer} isLoggedIn={user !== null} isReady={isCheckoutReady} />;
}

// The place as if these trips were never made.
function withoutTrips(listing: Listing, trips: Trip[]) {
  const booked: { from: string; to: string; roomId?: string | null }[] = [...listing.booked];
  for (const trip of trips) {
    const index = booked.findIndex(
      (stay) => stay.from === trip.from && stay.to === trip.to && (stay.roomId ?? null) === trip.roomId,
    );
    if (index >= 0) booked.splice(index, 1);
  }
  return { ...listing, booked } as Listing;
}
