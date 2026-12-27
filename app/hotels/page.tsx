import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DestinationLinks } from "@/components/destination-links";
import { ListingCard } from "@/components/listing-card";
import { Reveal } from "@/components/reveal";
import { buttonVariants } from "@/components/ui/button";
import { VisitorCountry } from "@/components/visitor-country";
import { getLocalArea, getOrder } from "@/lib/nearby";
import { findPlaces } from "@/lib/places";
import { emptySearch, getSearchUrl } from "@/lib/search";
import { cn } from "@/lib/utils";
import { getVisitor } from "@/lib/visitor";
import type { Listing } from "@/types";

export const metadata: Metadata = {
  title: "Hotels | BookIN",
  description: "Hotels with photos, room types, guest scores and the price of one night.",
  alternates: { canonical: "/hotels" },
};

const batchSize = 12;
const gridClass = "mt-5 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3";

export default function HotelsPage() {
  return (
    <main>
      <h1 className="sr-only">Hotels</h1>
      <Suspense fallback={<LoadingHotels />}>
        <Hotels />
      </Suspense>
    </main>
  );
}

async function Hotels() {
  const visitor = await getVisitor();
  const local = await getLocalArea("hotel", visitor, 3, batchSize);
  const others = await findPlaces(
    { type: "hotel", notInCountries: local?.countries, ...getOrder(visitor) },
    batchSize,
  );

  return (
    <>
      <div className="px-5 pt-6 md:px-6 lg:px-12">
        <VisitorCountry visitor={visitor} />
        {local && <HotelGrid title={`Hotels in ${local.name}`} hotels={local.listings} />}
        <HotelGrid
          title={local ? "Hotels in other countries" : "Hotels around the world"}
          hotels={others.listings}
        />
        <Link
          href={getSearchUrl({ ...emptySearch, type: "hotels" })}
          className={cn(buttonVariants({ variant: "outline", size: "xl" }), "mt-10 border-foreground")}
        >
          Show all hotels
        </Link>
      </div>
      <DestinationLinks visitor={visitor} />
    </>
  );
}

function HotelGrid({ title, hotels }: { title: string; hotels: Listing[] }) {
  if (hotels.length === 0) return null;
  return (
    <section className="mt-8 md:mt-10">
      <h2 className="text-lg font-semibold tracking-[-0.01em] md:text-xl">{title}</h2>
      <ul className={gridClass}>
        {hotels.map((hotel) => (
          <li key={hotel.id}>
            <Reveal>
              <ListingCard listing={hotel} size="large" />
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LoadingHotels() {
  return (
    <div role="status" aria-label="Loading hotels" className="px-5 pt-6 md:px-6 lg:px-12">
      <div className="h-10 w-36 rounded-full bg-muted" />
      <div className="mt-8 h-7 w-52 rounded-md bg-muted md:mt-10" />
      <div className={gridClass}>
        {[1, 2, 3].map((card) => (
          <div key={card} className="aspect-20/19 animate-pulse rounded-3xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
