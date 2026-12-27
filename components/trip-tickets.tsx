import Link from "next/link";

import { ListingRow } from "@/components/listing-row";
import { NearPhoto } from "@/components/near-photo";
import { getPhotoUrl } from "@/lib/listings";
import { findPlaces, getPlacesById } from "@/lib/places";
import { emptySearch, getSearchUrl } from "@/lib/search";
import { allTripKinds, tripKinds, type TripKind } from "@/lib/trip-kinds";

// The photo on each ticket is the first photo of this place. "focus" is the part of the
// photo that stays in view.
const covers: Record<TripKind, { id: string; focus: string }> = {
  cabins: { id: "naran-pine-cabin", focus: "50% 60%" },
  pools: { id: "sydney-pool-house", focus: "55% 50%" },
  beaches: { id: "kassandra-bay-hotel", focus: "50% 70%" },
  mountains: { id: "bohinj-chalet", focus: "62% 50%" },
  cottages: { id: "dorset-thatched-cottage", focus: "62% 50%" },
  flats: { id: "pimlico-terrace-flat", focus: "70% 50%" },
};

// "What kind of trip?" on the homepage: a row of boarding passes, one for each kind.
export async function TripTickets() {
  const tickets = await loadTickets().catch(() => []);
  if (tickets.length === 0) return null;

  return (
    <ListingRow
      title="What kind of trip?"
      note="Pick one and see every place like it."
      trackClassName="mt-0 mb-0 auto-cols-[min(82%,22rem)] gap-4 pt-7 pb-11 sm:auto-cols-[22rem] md:auto-cols-[24.5rem] md:gap-5.5 xl:auto-cols-[24.5rem]"
    >
      {tickets.map(({ kind, photo, total }) => (
        <Link
          key={kind}
          href={getSearchUrl({ ...emptySearch, kind })}
          className="ticket block rounded-[1.125rem] outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
        >
          <span className="ticket-paper flex aspect-[1.556]">
            <span className="relative w-[64.3%] shrink-0 overflow-hidden">
              <NearPhoto
                src={getPhotoUrl(photo)}
                alt=""
                fill
                sizes="(min-width: 768px) 16rem, 48vw"
                className="object-cover"
                style={{ objectPosition: covers[kind].focus }}
              />
            </span>
            <span className="flex min-w-0 flex-1 flex-col justify-between border-l-2 border-dashed border-[#cfcabf] py-4 pr-1.5 pl-3 md:py-5 md:pr-3.5 md:pl-4">
              <span>
                <span className="block text-xs text-[#6b6559]">Trip</span>
                <span className="block text-[min(1.0625rem,4.3vw)] leading-tight font-semibold tracking-[-0.02em] md:text-[1.3125rem]">
                  {tripKinds[kind].name}
                </span>
              </span>
              <span>
                <span className="block text-xs text-[#6b6559]">Places</span>
                <span className="block font-semibold tabular-nums">{total}</span>
              </span>
              <span className="ticket-bars mr-1 h-6 md:mr-0 md:h-7.5" aria-hidden />
            </span>
          </span>
        </Link>
      ))}
    </ListingRow>
  );
}

async function loadTickets() {
  const [places, totals] = await Promise.all([
    getPlacesById(allTripKinds.map((kind) => covers[kind].id)),
    Promise.all(allTripKinds.map(async (kind) => (await findPlaces(tripKinds[kind].filters, 1)).total)),
  ]);
  return allTripKinds.flatMap((kind, index) => {
    const photo = places.find((place) => place.id === covers[kind].id)?.photos[0];
    // No ticket for a trip without places.
    return photo && totals[index] > 0 ? [{ kind, photo, total: totals[index] }] : [];
  });
}
