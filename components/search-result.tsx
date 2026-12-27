import { Star } from "lucide-react";

import { CardPhoto } from "@/components/card-photo";
import { CompareButton } from "@/components/compare-button";
import { FavoriteButton } from "@/components/favorite-button";
import { ListingLink } from "@/components/listing-link";
import { PhotoMorph } from "@/components/photo-morph";
import { getListingUrl, getNightPrice, getPhotoUrl, getShortName, getStayPrice, isGuestFavorite, money } from "@/lib/listings";
import { amenityOfNeed, countGuests, countNights, getTripQuery, type Search } from "@/lib/search";
import type { Listing } from "@/types";

// A wide card with the photo at the left, for the list next to the map.
export function SearchResult({ listing, search, isTop }: { listing: Listing; search: Search; isTop?: boolean }) {
  const name = getShortName(listing);
  const trip = getTripQuery(search);
  const href = trip ? `${getListingUrl(listing)}?${trip}` : getListingUrl(listing);
  const guests = countGuests(search);
  const nights = countNights(search);
  // What the guest asked for comes first.
  const wanted = search.needs.map((need) => amenityOfNeed[need]);
  const amenities = [...wanted, ...listing.amenities.filter((item) => !wanted.includes(item))].slice(0, 3);

  return (
    <article className="group relative flex gap-3.5 md:gap-5">
      <div className="relative h-28 w-24 min-[360px]:w-31 shrink-0 self-start rounded-2xl ring-primary ring-offset-2 transition-shadow group-data-active/row:ring-3 md:h-40 md:w-[40%] md:max-w-60 md:rounded-[1.25rem]">
        <PhotoMorph id={listing.id}>
          <div className="relative size-full overflow-hidden rounded-[inherit] bg-muted">
            <CardPhoto isTop={isTop} photos={listing.photos} sizes="(min-width: 768px) 15rem, 8rem" />
          </div>
        </PhotoMorph>
        {isGuestFavorite(listing) && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 hidden rounded-full bg-white/90 px-2.5 py-1.5 text-[0.6875rem] leading-none font-semibold shadow-sm md:block">
            Guest favorite
          </span>
        )}
        <FavoriteButton listing={{ id: listing.id, city: listing.city }} name={name} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col text-sm md:py-1">
        <div className="flex justify-between gap-3 text-[0.9375rem]">
          <h2 className="truncate font-semibold">
            {/* The after: part stretches the link over the whole card. */}
            <ListingLink
              id={listing.id}
              href={href}
              className="outline-none after:absolute after:inset-0 after:rounded-[1.25rem] focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
            >
              {name}
            </ListingLink>
          </h2>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Star className="size-[0.7em] fill-current" aria-hidden />
            <span className="sr-only">Rated</span>
            {listing.rating.toFixed(2)}
            <span className="hidden text-muted-foreground 2xl:inline">({listing.reviewCount})</span>
          </span>
        </div>
        <p className="truncate text-muted-foreground">
          {listing.type === "home" ? listing.title : `${listing.city}, ${listing.country}`}
        </p>
        <p className="mt-2 hidden text-[0.8125rem] text-muted-foreground md:line-clamp-2">{amenities.join(" · ")}</p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5 md:flex-row-reverse md:pt-2">
          <p className="md:text-right">
            <span className="text-base font-semibold md:text-lg">
              {money(getNightPrice(listing, guests, search.from, search.to))}
            </span>{" "}
            a night
            {nights > 1 && (
              <span className="block text-[0.8125rem] text-muted-foreground">
                {money(getStayPrice(listing, nights, guests, search.from, search.to))} for {nights} nights
              </span>
            )}
          </p>
          <CompareButton
            place={{ id: listing.id, name, photoUrl: getPhotoUrl(listing.photos[0]), photoAlt: listing.photos[0].alt }}
          />
        </div>
      </div>
    </article>
  );
}
