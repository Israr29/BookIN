import type { Metadata } from "next";
import { Suspense } from "react";

import { HomeHero } from "@/components/home-hero";
import { LoadingRows, StayRows } from "@/components/stay-rows";
import { TripTickets } from "@/components/trip-tickets";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function AllPage() {
  return (
    <main>
      <HomeHero />
      <TripTickets />
      <Suspense fallback={<LoadingRows />}>
        <StayRows withHotels={true} />
      </Suspense>
    </main>
  );
}
