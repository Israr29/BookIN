import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageLinks } from "@/components/page-links";
import { PutOnMap } from "@/components/search-map-state";
import { SearchResult } from "@/components/search-result";
import { SearchRow } from "@/components/search-row";
import { buttonVariants } from "@/components/ui/button";
import { getDateProblem } from "@/lib/booking";
import { getListingUrl, getNightPrice, getPhotoUrl, getShortName, type Pin, type PinPlace } from "@/lib/listings";
import { findPins, findPlaces, type Filters } from "@/lib/places";
import { amenityOfNeed, countGuests, getSearchUrl, getTripQuery, noFilters, readSearch, type Search } from "@/lib/search";
import { tripKinds } from "@/lib/trip-kinds";

export const metadata: Metadata = {
  title: "Search | BookIN",
  description: "Search homes and hotels by place, dates and guests, and see them on a map with prices.",
  alternates: { canonical: "/search" },
};

const pageSize = 12;

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<LoadingResults />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const get = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const search = readSearch(get);
  const page = readPage(get("page"));

  await connection(); // the date below must be the date of the visit
  const dateProblem = getDateProblem(search.from, search.to, getEarliestToday());
  if (dateProblem) {
    return (
      <NoResults
        title="These dates don't work"
        text={dateProblem}
        href={getSearchUrl({ ...search, from: "", to: "" })}
        button="Search without dates"
      />
    );
  }

  const kind = search.kind ? tripKinds[search.kind] : undefined;
  const kindFilters: Filters = kind?.filters ?? {};
  const filters: Filters = {
    propertyTypes: kindFilters.propertyTypes,
    type: ({ all: undefined, homes: "home", hotels: "hotel" } as const)[search.type],
    where: search.where,
    from: search.from,
    to: search.to,
    guests: countGuests(search),
    amenityGroups: [...(kindFilters.amenityGroups ?? []), ...search.needs.map((need) => [amenityOfNeed[need]])],
    minRating: search.minRating,
  };
  // The list only loads the 12 places of this page. The map gets a price tag for all of
  // them, also the ones above the highest price, because the price slider needs those.
  const [{ listings, total }, places] = await Promise.all([
    findPlaces({ ...filters, maxPrice: search.maxPrice || undefined }, pageSize, (page - 1) * pageSize),
    findPins(filters),
  ]);
  const pins = places.map((place) => toPin(place, search));

  const searchUrl = getSearchUrl(search);
  if (listings.length === 0 && page > 1) redirect(searchUrl);

  const noun = { all: "place", homes: "home", hotels: "hotel" }[search.type];
  const [one, many] = kind
    ? [kind.one.replace(/^place/, noun), kind.many.replace(/^places/, `${noun}s`)]
    : [noun, `${noun}s`];

  if (listings.length === 0) {
    const withoutFilters = getSearchUrl({ ...search, ...noFilters });
    const hasFilters = withoutFilters !== searchUrl;
    return (
      <NoResults
        pins={pins}
        title={`No ${many} match your search`}
        text={
          hasFilters
            ? "Try a higher price or fewer filters."
            : "Try other dates, fewer guests or a different destination."
        }
        href={hasFilters ? withoutFilters : "/search"}
        button={hasFilters ? "Clear the filters" : "Show all places"}
      />
    );
  }

  const summary = `${total} ${total === 1 ? one : many}${search.where && ` in ${search.where}`}`;
  return (
    <>
      <PutOnMap pins={pins} summary={summary} />
      <h1 className="mb-5 text-lg font-semibold xl:text-xl">{summary}</h1>
      <ul>
        {listings.map((listing, index) => (
          <SearchRow key={listing.id} id={listing.id}>
            <SearchResult listing={listing} search={search} isTop={index < 4} />
          </SearchRow>
        ))}
      </ul>
      <PageLinks url={searchUrl} page={page} pageCount={Math.ceil(total / pageSize)} />
    </>
  );
}

type NoResultsProps = { pins?: Pin[]; title: string; text: string; href: string; button: string };

function NoResults({ pins = [], title, text, href, button }: NoResultsProps) {
  return (
    <div className="max-w-md py-6">
      <PutOnMap pins={pins} summary={`${title}. ${text}`} />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Link href={href} className={buttonVariants({ size: "xl", className: "mt-6" })}>
        {button}
      </Link>
    </div>
  );
}

function toPin(place: PinPlace, search: Search): Pin {
  const trip = getTripQuery(search);
  return {
    id: place.id,
    href: trip ? `${getListingUrl(place)}?${trip}` : getListingUrl(place),
    name: getShortName(place),
    place: `${place.city}, ${place.country}`,
    photoUrl: getPhotoUrl(place.photo),
    photoAlt: place.photo.alt,
    rating: place.rating,
    price: getNightPrice(place, countGuests(search), search.from, search.to),
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

// Our server runs on world time. For a visitor in America it can still be yesterday.
const getEarliestToday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

function readPage(text = "") {
  return /^[1-9]\d{0,4}$/.test(text) ? Number(text) : 1;
}

function LoadingResults() {
  return (
    <div role="status" aria-label="Loading places">
      <div className="mb-5 h-7 w-40 rounded-md bg-muted" />
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex gap-3.5 border-b py-5 first-of-type:pt-0 md:gap-5">
          <div className="h-28 w-31 shrink-0 animate-pulse rounded-2xl bg-muted md:h-40 md:w-[40%] md:max-w-60" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="h-4 w-1/2 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
