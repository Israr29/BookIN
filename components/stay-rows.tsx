import { DestinationLinks } from "@/components/destination-links";
import { ListingCard } from "@/components/listing-card";
import { ListingRow } from "@/components/listing-row";
import { VisitorCountry } from "@/components/visitor-country";
import { getLocalArea, getOrder } from "@/lib/nearby";
import { findPlaces, type Filters } from "@/lib/places";
import { getVisitor } from "@/lib/visitor";
import type { Listing } from "@/types";

const cardsPerRow = 12; // we never load more than this for one row

// The rows of cards on the All page and the Homes page.
export async function StayRows({ withHotels }: { withHotels: boolean }) {
  const visitor = await getVisitor();

  // Places near the visitor come first.
  const [localHomes, localHotels] = await Promise.all([
    getLocalArea("home", visitor, 4, cardsPerRow),
    withHotels ? getLocalArea("hotel", visitor, 3, cardsPerRow) : null,
  ]);

  // The rows below them show other countries, so nothing appears twice.
  const load = async (filters: Filters) =>
    (await findPlaces({ ...getOrder(visitor), ...filters }, cardsPerRow)).listings;
  const homes: Filters = { type: "home", notInCountries: localHomes?.countries };
  const cabinTypes = ["Cabin", "Cottage"];
  const houseTypes = ["Villa", "House", "Apartment"];

  const [cabins, poolHomes, houses, hotels] = await Promise.all([
    load({ ...homes, propertyTypes: cabinTypes }),
    load({ ...homes, propertyTypes: houseTypes, amenity: "Pool" }),
    load({ ...homes, propertyTypes: houseTypes, withoutAmenity: "Pool" }),
    withHotels ? load({ type: "hotel", notInCountries: localHotels?.countries }) : [],
  ]);

  const rows: { title: string; listings: Listing[] }[] = [
    { title: `Homes in ${localHomes?.name}`, listings: localHomes?.listings ?? [] },
    { title: `Hotels in ${localHotels?.name}`, listings: localHotels?.listings ?? [] },
    { title: "Cabins and cottages", listings: cabins },
    { title: "Homes with a pool", listings: poolHomes },
    { title: "Houses and apartments", listings: houses },
    { title: localHotels ? "Hotels in other countries" : "Hotels guests like", listings: hotels },
  ];

  return (
    <>
      <div className="px-5 pt-6 md:px-6 lg:px-12">
        <VisitorCountry visitor={visitor} />
      </div>
      {rows
        .filter((row) => row.listings.length > 0)
        .map((row, rowIndex) => (
          <ListingRow key={row.title} title={row.title}>
            {row.listings.map((listing, index) => (
              // The homepage has its windows and tickets above the first row.
              <ListingCard key={listing.id} listing={listing} isTop={!withHotels && rowIndex === 0 && index < 6} />
            ))}
          </ListingRow>
        ))}
      <DestinationLinks visitor={visitor} />
    </>
  );
}

export function LoadingRows() {
  return (
    <div role="status" aria-label="Loading places" className="overflow-hidden px-5 pt-6 md:px-6 lg:px-12">
      <div className="h-10 w-36 rounded-full bg-muted" />
      {[1, 2, 3].map((row) => (
        <div key={row} className="mt-8 md:mt-10">
          <div className="h-7 w-52 rounded-md bg-muted" />
          <div className="mt-3 grid auto-cols-[max(44%,9.5rem)] grid-flow-col gap-3 sm:auto-cols-[30%] md:auto-cols-[calc((100%-2.25rem)/4)] xl:auto-cols-[calc((100%-3.75rem)/6)]">
            {[1, 2, 3, 4, 5, 6].map((card) => (
              <div key={card} className="pb-13">
                <div className="aspect-20/19 animate-pulse rounded-[1.25rem] bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
