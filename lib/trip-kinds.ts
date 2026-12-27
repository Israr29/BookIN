import type { Filters } from "@/lib/places";

// The kinds of trips on the homepage tickets and in the filters of the search page. The
// short names are the ones in the page address: /search?kind=cabins
export const tripKinds = {
  cabins: { name: "Cabins", one: "cabin", many: "cabins", filters: { propertyTypes: ["Cabin"] } },
  pools: { name: "Pools", one: "place with a pool", many: "places with a pool", filters: { amenityGroups: [["Pool"]] } },
  beaches: {
    name: "Beaches",
    one: "place near a beach",
    many: "places near a beach",
    filters: { amenityGroups: [["Beach access", "Beach nearby"]] }, // one of these is enough
  },
  mountains: {
    name: "Mountains",
    one: "place with a mountain view",
    many: "places with a mountain view",
    filters: { amenityGroups: [["Mountain view"]] },
  },
  cottages: { name: "Cottages", one: "cottage", many: "cottages", filters: { propertyTypes: ["Cottage"] } },
  flats: { name: "City flats", one: "city flat", many: "city flats", filters: { propertyTypes: ["Apartment"] } },
} satisfies Record<string, { name: string; one: string; many: string; filters: Filters }>;

export type TripKind = keyof typeof tripKinds;
export const allTripKinds = Object.keys(tripKinds) as TripKind[];

export const isTripKind = (value: unknown): value is TripKind => allTripKinds.includes(value as TripKind);
