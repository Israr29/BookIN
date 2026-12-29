import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AmenityList } from "@/components/amenity-list";
import { AreaMap } from "@/components/area-map";
import { Availability } from "@/components/availability";
import { Avatar } from "@/components/avatar";
import { Bedrooms } from "@/components/bedrooms";
import { BookingBar } from "@/components/booking-bar";
import { BookingCard } from "@/components/booking-card";
import { PageDiscountCard } from "@/components/discount-card";
import { FavoriteButton } from "@/components/favorite-button";
import { Highlights } from "@/components/highlights";
import { HostCard } from "@/components/host-card";
import { BackButton, ShareButton } from "@/components/listing-actions";
import { ListingCard } from "@/components/listing-card";
import { ListingReviews } from "@/components/listing-reviews";
import { ListingRow } from "@/components/listing-row";
import { LoadingPhotos } from "@/components/loading-photos";
import { PhotoGallery } from "@/components/photo-gallery";
import { RatingBox } from "@/components/rating-box";
import { Reveal } from "@/components/reveal";
import { RoomList } from "@/components/room-list";
import { SectionNav } from "@/components/section-nav";
import { ThingsToKnow } from "@/components/things-to-know";
import { getListingUrl, getShortName } from "@/lib/listings";
import { getOffer } from "@/lib/offers";
import { findPlace, getHost, getNearby } from "@/lib/places";
import type { Listing } from "@/types";

type Type = Listing["type"];
type Props = { type: Type; params: Promise<{ id: string }> };

// One page for every home and hotel. The id in the address says which one to
// show. Used by app/homes/[id]/page.tsx and app/hotels/[id]/page.tsx.
export function ListingPage(props: Props) {
  return (
    <Suspense fallback={<LoadingListing />}>
      <ListingDetails {...props} />
    </Suspense>
  );
}

async function ListingDetails({ type, params }: Props) {
  const { id } = await params;
  const listing = await findPlace(type, id);
  if (!listing) notFound();

  const [host, nearby, offer] = await Promise.all([
    getHost(listing.hostId),
    getNearby(listing.id, 10),
    getOffer(),
  ]);
  const name = getShortName(listing);
  const saving = { id: listing.id, city: listing.city };
  // Everything about the trip comes from the page address, which is only known
  // when someone visits. The rest of the page doesn't wait for it.
  const loadingBox = <div className="h-96 animate-pulse rounded-2xl bg-muted" />;

  return (
    <main>
      <SectionNav listing={listing} />
      <div className="mx-auto max-w-[76rem] md:px-6 md:pt-6 lg:px-12">
        <div className="hidden items-center justify-between gap-6 md:mb-5 md:flex">
          <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em]">{listing.title}</h1>
          <div className="-mr-3 flex shrink-0">
            <ShareButton title={listing.title} look="text" />
            <FavoriteButton listing={saving} name={name} look="text" />
          </div>
        </div>

        <div id="photos" className="relative scroll-mt-44">
          <PhotoGallery id={listing.id} photos={listing.photos} />
          <div className="md:hidden">
            <BackButton
              fallback={`/${type}s`}
              className="absolute top-4 left-4 z-10 flex size-9 items-center justify-center rounded-full bg-background shadow-sm"
            />
            <div className="absolute top-4 right-14 z-10">
              <ShareButton title={listing.title} look="icon" />
            </div>
            <div className="absolute top-2 right-0">
              <FavoriteButton listing={saving} name={name} />
            </div>
          </div>
        </div>

        {/* On phones this part covers the bottom edge of the photo. */}
        <div className="relative z-20 gap-14 bg-background px-5 max-md:-mt-6 max-md:rounded-t-3xl md:px-0 lg:grid lg:grid-cols-[minmax(0,1fr)_21.5rem] xl:gap-20 xl:grid-cols-[minmax(0,1fr)_23.25rem]">
          <div className="divide-y">
            <section className="py-7 max-md:text-center">
              <h1 className="mb-3 text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] md:hidden">
                {listing.title}
              </h1>
              <h2 className="max-md:text-muted-foreground md:text-[1.375rem] md:font-semibold md:tracking-[-0.01em]">
                {listing.type === "home" ? listing.propertyType : "Hotel"} in {listing.city}, {listing.country}
              </h2>
              <p className="mt-1 max-md:text-muted-foreground">{getSummary(listing)}</p>
              <RatingBox listing={listing} />
            </section>

            <section className="flex items-center gap-4 py-6">
              <Avatar name={host.name} className="size-11 text-lg" />
              <div>
                <p className="font-medium">Hosted by {host.name}</p>
                <p className="text-sm text-muted-foreground">Hosting since {host.hostingSince}</p>
              </div>
            </section>

            {offer && (
              <section className="py-6 lg:hidden">
                <Suspense>
                  <PageDiscountCard listing={listing} offer={offer} />
                </Suspense>
              </section>
            )}

            <section className="py-8">
              <Highlights listing={listing} />
            </section>

            <Section title={listing.type === "home" ? "About this home" : "About this hotel"}>
              <p className="mt-4 leading-relaxed">{listing.description}</p>
            </Section>

            {listing.type === "home" && (
              <Section title="Where you'll sleep">
                <Bedrooms home={listing} />
              </Section>
            )}

            {listing.type === "hotel" && (
              <Section title="Choose your room">
                <Suspense fallback={<div className="mt-5">{loadingBox}</div>}>
                  <RoomList hotel={listing} />
                </Suspense>
              </Section>
            )}

            <Section id="amenities" title="What this place offers">
              <AmenityList amenities={listing.amenities} />
            </Section>

            <section id="availability" className="scroll-mt-24 py-10">
              <Suspense fallback={loadingBox}>
                <Availability listing={listing} />
              </Suspense>
            </section>
          </div>

          <div id="booking" className="hidden pt-8 pb-10 lg:block">
            <Suspense fallback={loadingBox}>
              <BookingCard listing={listing} offer={offer} />
            </Suspense>
          </div>
        </div>

        <div className="divide-y border-t px-5 md:px-0">
          <section id="reviews" className="scroll-mt-24 py-10">
            <ListingReviews listing={listing} />
          </section>

          <Section id="location" title="Where you'll be">
            <p className="mt-3">
              {listing.city}, {listing.country}
            </p>
            <AreaMap city={listing.city} country={listing.country} latitude={listing.latitude} longitude={listing.longitude} />
          </Section>

          <Section title="Meet your host">
            <HostCard host={host} />
          </Section>

          <Section title="Things to know">
            <ThingsToKnow listing={listing} />
          </Section>
        </div>
      </div>

      <div className="mx-auto max-w-[76rem] pb-12">
        <ListingRow title="More places to stay">
          {nearby.map((other) => (
            <ListingCard key={other.id} listing={other} />
          ))}
        </ListingRow>
      </div>

      <Suspense>
        <BookingBar listing={listing} offer={offer} />
      </Suspense>
    </main>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 py-10">
      <Reveal>
        <h2 className="text-[1.375rem] font-semibold tracking-[-0.01em]">{title}</h2>
        {children}
      </Reveal>
    </section>
  );
}

function getSummary(listing: Listing) {
  if (listing.type === "hotel") {
    return `${listing.rooms.length} room types · up to ${Math.max(...listing.rooms.map((room) => room.guests))} guests in a room`;
  }
  const count = (number: number, word: string) => `${number} ${word}${number === 1 ? "" : "s"}`;
  return [
    count(listing.guests, "guest"),
    count(listing.bedrooms, "bedroom"),
    count(listing.beds, "bed"),
    count(listing.bathrooms, "bathroom"),
  ].join(" · ");
}

// Shown for a moment after a click, until the page is ready.
function LoadingListing() {
  return (
    <main role="status" aria-label="Loading" className="mx-auto w-full max-w-[76rem] md:px-6 md:pt-6 lg:px-12">
      <div className="mb-5 hidden h-9 w-80 rounded-md bg-muted md:block" />
      <LoadingPhotos />
      <div className="min-h-screen space-y-3 px-5 pt-8 md:px-0">
        <div className="h-7 w-64 rounded-md bg-muted" />
        <div className="h-5 w-48 rounded-md bg-muted" />
      </div>
    </main>
  );
}

export async function getListingMetadata(type: Type, id: string): Promise<Metadata> {
  const listing = await findPlace(type, id);
  if (!listing) return { title: "Page not found | BookIN" };
  const [photo] = listing.photos;
  return {
    title: `${listing.title}, ${listing.city} | BookIN`,
    description: listing.description,
    // The same page with dates in its address isn't another page for search engines.
    alternates: { canonical: getListingUrl(listing) },
    openGraph: {
      siteName: "BookIN",
      type: "website",
      images: [{ url: `https://images.unsplash.com/${photo.id}?fm=jpg&fit=crop&w=1200&h=630&q=70`, width: 1200, height: 630, alt: photo.alt }],
    },
  };
}
