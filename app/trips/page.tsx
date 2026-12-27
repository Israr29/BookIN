import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginPrompt } from "@/components/login-prompt";
import { TripCard } from "@/components/trip-card";
import { buttonVariants } from "@/components/ui/button";
import { getAccount } from "@/lib/account";
import { getPlacesById } from "@/lib/places";
import { getTrips } from "@/lib/trips";
import type { Trip } from "@/types";

export const metadata: Metadata = { title: "Trips | BookIN", robots: { index: false } };

export default function TripsPage() {
  return (
    <main className="px-5 pt-10 pb-16 md:px-6 lg:px-12">
      <Suspense fallback={<div role="status" aria-label="Loading trips" className="h-9 w-40 animate-pulse rounded-md bg-muted" />}>
        <Trips />
      </Suspense>
    </main>
  );
}

async function Trips() {
  const { user } = await getAccount();
  if (!user) return <LoginPrompt title="Trips" text="Log in to see your trips" />;

  const trips = await getTrips();
  const listings = await getPlacesById([...new Set(trips.map((trip) => trip.listingId))]);
  const today = new Date().toISOString().slice(0, 10);
  const isPast = (trip: Trip) => trip.to < today;
  const groups = [
    // The next trip comes first.
    { title: "Upcoming", trips: trips.filter((trip) => trip.status !== "cancelled" && !isPast(trip)).reverse() },
    { title: "Past", trips: trips.filter((trip) => trip.status === "confirmed" && isPast(trip)) },
    { title: "Cancelled", trips: trips.filter((trip) => trip.status === "cancelled") },
  ].filter((group) => group.trips.length > 0);

  return (
    <>
      <h1 className="text-[2rem] font-semibold tracking-tight">Trips</h1>
      {groups.length === 0 && (
        <>
          <p className="mt-6 text-xl font-semibold">No trips yet</p>
          <p className="mt-2 mb-6 text-muted-foreground">When you book a home or hotel, you find it here.</p>
          <Link href="/" className={buttonVariants({ size: "xl" })}>
            Find places
          </Link>
        </>
      )}
      {groups.map((group) => (
        <section key={group.title} className="mt-10">
          <h2 className="mb-5 text-xl font-semibold">{group.title}</h2>
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {group.trips.map((trip) => {
              const listing = listings.find((item) => item.id === trip.listingId);
              return (
                listing && (
                  <li key={trip.id}>
                    <TripCard trip={trip} listing={listing} />
                  </li>
                )
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
