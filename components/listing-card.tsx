import { Star } from "lucide-react";

import { CardPhoto } from "@/components/card-photo";
import { FavoriteButton } from "@/components/favorite-button";
import { ListingLink } from "@/components/listing-link";
import { PhotoMorph } from "@/components/photo-morph";
import { PhotoSlider } from "@/components/photo-slider";
import {
  getListingUrl,
  getPhotoUrl,
  getShortName,
  getStayPrice,
  isGuestFavorite,
} from "@/lib/listings";
import { countGuests, countNights, emptySearch, getTripQuery, type Search } from "@/lib/search";
import type { Listing } from "@/types";

type Props = {
  listing: Listing;
  search?: Search; // the dates and guests someone searched for
  // "small" is for the rows on the homepage, "large" for search results.
  size?: "small" | "large";
  isTop?: boolean; // shows right when the page opens
};

export function ListingCard({ listing, search = emptySearch, size = "small", isTop }: Props) {
  const name = getShortName(listing);
  const nights = countNights(search) || 2;
  const trip = getTripQuery(search);
  const href = trip ? `${getListingUrl(listing)}?${trip}` : getListingUrl(listing);
  const price = getStayPrice(listing, nights, countGuests(search), search.from, search.to).toLocaleString("en-US");
  const nightsText = nights === 1 ? "1 night" : `${nights} nights`;
  const rating = (
    <span className="inline-flex items-center gap-1">
      <Star className="size-[0.7em] fill-current" aria-hidden />
      <span className="sr-only">Rated</span>
      {listing.rating.toFixed(2)}
    </span>
  );

  return (
    <article className="group relative transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1.5">
      <div
        className={
          size === "small"
            ? "relative aspect-20/19 overflow-hidden rounded-[1.25rem] bg-muted transition-shadow duration-300 group-hover:shadow-[0_14px_24px_-8px_rgb(0_0_0/0.35)]"
            : "relative aspect-20/19 overflow-hidden rounded-3xl bg-muted transition-shadow duration-300 group-hover:shadow-[0_14px_24px_-8px_rgb(0_0_0/0.35)]"
        }
      >
        <PhotoMorph id={listing.id}>
          <div className="relative size-full">
            {size === "small" ? (
              <CardPhoto photos={listing.photos} isTop={isTop} shape="20:19" sizes="(min-width: 1280px) 16vw, (min-width: 768px) 25vw, 40vw" />
            ) : (
              <PhotoSlider
                slides={listing.photos.map((photo) => ({ url: getPhotoUrl(photo, "20:19"), alt: photo.alt }))}
                sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
              />
            )}
          </div>
        </PhotoMorph>
        {isGuestFavorite(listing) && (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1.5 text-[0.6875rem] leading-none font-semibold shadow-sm">
            Guest favorite
          </span>
        )}
      </div>
      <FavoriteButton listing={{ id: listing.id, city: listing.city }} name={name} />

      {size === "small" ? (
        <div className="px-1 pt-2">
          <h3 className="truncate text-[0.8125rem] leading-snug font-medium">
            {/* The after: part stretches the link over the text and the photo. It also covers the gap
                below a lifted card, so the card doesn't jump at its lower edge. */}
            <ListingLink id={listing.id} href={href} className="outline-none after:absolute after:inset-0 after:rounded-[1.25rem] motion-safe:group-hover:after:-bottom-1.5 focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
              {name}
            </ListingLink>
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            ${price} for {nightsText} <span aria-hidden>·</span> {rating}
          </p>
        </div>
      ) : (
        <ListingLink id={listing.id} href={href} className="mt-3 block rounded-lg text-[0.9375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <span className="flex justify-between gap-3">
            <h3 className="truncate font-medium">{name}</h3>
            <span className="shrink-0">
              {rating} ({listing.reviewCount})
            </span>
          </span>
          <span className="block truncate text-muted-foreground">
            {listing.type === "home"
              ? `${listing.title} · ${listing.beds} ${listing.beds === 1 ? "bed" : "beds"}`
              : `${listing.city}, ${listing.country}`}
          </span>
          <span className="mt-1 block">
            <span className="font-medium underline underline-offset-2">${price}</span> for {nightsText}
          </span>
        </ListingLink>
      )}
    </article>
  );
}
