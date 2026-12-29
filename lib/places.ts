import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Destination, PinPlace } from "@/lib/listings";
import { reportProblem } from "@/lib/problems";
import { database } from "@/lib/supabase";
import type { Host, Listing, Review } from "@/types";

// Every question about homes and hotels that we ask the database. The tables
// are in supabase/listings.sql.
//
// "use cache" remembers an answer, so a hundred visitors don't mean a hundred
// questions. With "minutes" we ask again after a minute, so a change you make in
// Supabase shows up soon after.

export type Filters = {
  type?: Listing["type"];
  where?: string;
  from?: string;
  to?: string;
  guests?: number;
  propertyTypes?: string[];
  amenity?: string;
  withoutAmenity?: string;
  inCountries?: string[];
  notInCountries?: string[];
  // The trip helper uses these. supabase/listings.sql explains each one.
  inPlaces?: string[];
  bedrooms?: number;
  bedKind?: string;
  beds?: number;
  maxPrice?: number;
  minPrice?: number;
  priceNights?: number;
  amenityGroups?: string[][];
  wordGroups?: string[][];
  sortBy?: "price" | "rating" | "value";
  minRating?: number;
  // These places come first in the list. Nothing is left out because of them.
  ownCountry?: string;
  nearCountries?: string[];
};

// "pricePerNight:price_per_night" means: give me price_per_night, but call it
// pricePerNight. The rooms and booked dates come along from their own tables.
const columns = `
  type, id, title, city, country, latitude, longitude, description, amenities, photos, scores,
  rating, reviewCount:review_count, hostId:host_id, propertyType:property_type,
  guests, bedrooms, beds, bathrooms, pricePerNight:price_per_night, cleaningFee:cleaning_fee,
  rooms (id, name, beds, guests, pricePerNight:price_per_night, roomsLeft:rooms_left),
  booked:booked_dates (roomId:room_id, from:first_night, to:checkout_day)
`;
const roomOrder = { referencedTable: "rooms" };

// A booking changes which dates are free, so it clears answers with this tag.
export const datesTag = "dates";

export const isListingId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-z0-9-]{1,100}$/.test(id);

function getDatabase() {
  if (database) return database;
  throw new Error("Homes and hotels come from Supabase. Fill in SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in .env.local.");
}

function check(error: { code: string } | null) {
  if (!error) return;
  // Supabase uses these codes when a table or function doesn't exist.
  const isMissing = ["PGRST202", "PGRST205", "42P01"].includes(error.code);
  throw new Error(
    isMissing
      ? "The tables for homes and hotels are missing. Run supabase/listings.sql in Supabase."
      : `Supabase couldn't load the homes and hotels (${error.code || "no answer"}).`,
  );
}

// The names that the find_listings function in supabase/listings.sql uses.
function toQuestion(filters: Filters) {
  return {
    only_type: filters.type,
    search_place: filters.where,
    from_day: filters.from || undefined,
    to_day: filters.to || undefined,
    guest_count: filters.guests,
    property_types: filters.propertyTypes,
    with_amenity: filters.amenity,
    without_amenity: filters.withoutAmenity,
    in_countries: filters.inCountries,
    not_in_countries: filters.notInCountries,
    own_country: filters.ownCountry,
    near_countries: filters.nearCountries,
    in_places: filters.inPlaces,
    min_bedrooms: filters.bedrooms,
    bed_kind: filters.bedKind,
    min_beds: filters.beds,
    max_price: filters.maxPrice,
    min_price: filters.minPrice, // only sent when it is set, so a database without it still works
    price_nights: filters.priceNights,
    amenity_groups: filters.amenityGroups,
    word_groups: filters.wordGroups,
    sort_by: filters.sortBy,
  };
}

type FoundPlaces = { listings: Listing[]; total: number; ignoresMinPrice?: boolean };

// One batch of places: "count" of them, after skipping the first "skip".
// "total" is how many there are in all batches together.
export async function findPlaces(filters: Filters, count: number, skip = 0): Promise<FoundPlaces> {
  "use cache";
  cacheLife("minutes");
  cacheTag(datesTag);

  const { data, error, count: total } = await getDatabase()
    .rpc(
      "find_listings",
      toQuestion(filters),
      { count: "exact" },
    )
    .select(columns)
    .gte("rating", filters.minRating ?? 0)
    .order("sort_order", roomOrder)
    .range(skip, skip + count - 1);

  // This code means we skipped past the last place.
  if (error?.code === "PGRST103") return { listings: [], total: 0 };
  // The database still has the version of find_listings without a lowest price. Then we search
  // without it and say so, instead of showing nothing.
  if (error?.code === "PGRST202" && filters.minPrice) {
    const found: FoundPlaces = await findPlaces({ ...filters, minPrice: undefined }, count, skip);
    return { ...found, ignoresMinPrice: true };
  }
  check(error);
  return { listings: data as unknown as Listing[], total: total ?? 0 };
}

// Every place for the map on the search page. It only asks for what a price tag and its
// small card need, so this stays light. 300 tags are plenty for one map.
export async function findPins(filters: Filters) {
  "use cache";
  cacheLife("minutes");
  cacheTag(datesTag);

  const { data, error } = await getDatabase()
    .rpc("find_listings", toQuestion(filters))
    .select(`
      type, id, title, city, country, latitude, longitude, rating, photo:photos->0,
      propertyType:property_type, pricePerNight:price_per_night, cleaningFee:cleaning_fee,
      rooms (id, guests, pricePerNight:price_per_night, roomsLeft:rooms_left),
      booked:booked_dates (roomId:room_id, from:first_night, to:checkout_day)
    `)
    .gte("rating", filters.minRating ?? 0)
    .limit(300);
  check(error);
  return data as unknown as PinPlace[];
}

export async function findPlace(type: Listing["type"], id: string) {
  if (!isListingId(id)) return undefined;
  const [listing] = await getPlacesById([id]);
  return listing?.type === type ? listing : undefined;
}

// In the same order as the ids.
export async function getPlacesById(ids: string[]) {
  "use cache";
  cacheLife("minutes");
  cacheTag(datesTag);
  return loadPlacesById(ids);
}

// The same without a saved copy. Checkout needs to know what is free right now.
export async function loadPlacesById(ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await getDatabase()
    .from("listings")
    .select(columns)
    .in("id", ids)
    .order("sort_order", roomOrder);
  check(error);
  const listings = data as unknown as Listing[];
  return ids.flatMap((id) => listings.find((listing) => listing.id === id) ?? []);
}

export async function getNearby(listingId: string, count: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(datesTag);

  const { data, error } = await getDatabase()
    .rpc("nearby_listings", { listing_id: listingId })
    .select(columns)
    .order("sort_order", roomOrder)
    .limit(count);
  check(error);
  return data as unknown as Listing[];
}

// The host, with a rating and review count over all of their places.
export async function getHost(hostId: string) {
  "use cache";
  cacheLife("minutes");

  const { data, error } = await getDatabase()
    .from("hosts")
    .select("id, name, about, hostingSince:hosting_since, listings (rating, reviewCount:review_count)")
    .eq("id", hostId)
    .single();
  check(error);
  const { listings, ...host } = data as unknown as Host & {
    listings: Pick<Listing, "rating" | "reviewCount">[];
  };
  const reviewCount = listings.reduce((sum, item) => sum + item.reviewCount, 0);
  // Places with more reviews count for more in the average.
  const points = listings.reduce((sum, item) => sum + item.rating * item.reviewCount, 0);
  return { ...host, reviewCount, rating: reviewCount ? points / reviewCount : 0 };
}

// Newest first.
export async function getReviews(listingId: string, count: number) {
  "use cache";
  cacheLife("minutes");

  const { data, error } = await getDatabase()
    .from("reviews")
    .select("id, listingId:listing_id, author, rating, date, text")
    .eq("listing_id", listingId)
    .order("date", { ascending: false })
    .limit(count);
  check(error);
  return data as unknown as Review[];
}

// The pages Next.js prepares when it builds the site. Every other home or hotel
// is made the first time someone opens it.
export async function getFirstIds(type: Listing["type"]) {
  const { data, error } = await getDatabase()
    .from("listings")
    .select("id")
    .eq("type", type)
    .order("sort_order")
    .limit(50);
  check(error);
  return data as { id: string }[];
}

// For the sitemap. Supabase sends at most 1000 rows at once.
export async function getAllAddresses() {
  "use cache";
  cacheLife("hours");

  const { data, error } = await getDatabase().from("listings").select("type, id").order("sort_order").limit(1000);
  check(error);
  return data as Pick<Listing, "type" | "id">[];
}

// Every city we have a place in. The header needs these on every page, so when
// the database is away we go on without them.
export async function getDestinations() {
  try {
    return await loadDestinations();
  } catch (error) {
    reportProblem("Could not load the destinations", error);
    return [];
  }
}

async function loadDestinations() {
  "use cache";
  cacheLife("hours");

  const { data, error } = await getDatabase().from("destinations").select("city, country, summary");
  check(error);
  return data as Destination[];
}
