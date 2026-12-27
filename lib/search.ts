import { isTripKind, type TripKind } from "@/lib/trip-kinds";

export type SearchType = "all" | "homes" | "hotels";

export type Search = {
  type: SearchType;
  where: string;
  from: string; // "2027-01-10", or "" when no date is chosen
  to: string;
  adults: number; // 13 or older
  children: number; // 2 to 12
  infants: number; // under 2
  // The filters on the search page.
  kind: TripKind | ""; // "" for any kind of trip
  maxPrice: number; // dollars for one night, or 0 for any price
  needs: Need[];
  minRating: number; // 0 for any rating
};

// What guests can ask for, and what we call it in the database. The short names are the
// ones in the page address.
export const amenityOfNeed = {
  wifi: "Wifi",
  pool: "Pool",
  kitchen: "Kitchen",
  parking: "Free parking",
  ac: "Air conditioning",
};
export type Need = keyof typeof amenityOfNeed;
export const allNeeds = Object.keys(amenityOfNeed) as Need[];

export const ratingChoices = [0, 4.5, 4.8];

export type GuestGroup = "adults" | "children" | "infants";

export const maxGuests = 16; // adults and children together
export const maxInfants = 5;

export const emptySearch: Search = {
  type: "all",
  where: "", from: "", to: "", adults: 0, children: 0, infants: 0,
  kind: "", maxPrice: 0, needs: [], minRating: 0,
};

export const noFilters = { type: "all", kind: "", maxPrice: 0, needs: [], minRating: 0 } satisfies Partial<Search>;

// The second check refuses days that don't exist, such as February 30.
function isDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && date.getTime() > 0 && date.toISOString().startsWith(value);
}

// Reads a search from the page address. Anything unexpected is ignored.
export function readSearch(get: (key: string) => string | null | undefined): Search {
  const from = get("from") ?? "";
  const to = get("to") ?? "";
  const datesOk = isDate(from) && isDate(to) && from < to;
  const type = get("type");
  return {
    type: type === "homes" || type === "hotels" ? type : "all",
    // Without characters that nobody can type. The database refuses some of them.
    where: (get("where") ?? "").replace(/[\p{Cc}\p{Cs}]/gu, "").trim().slice(0, 100),
    from: datesOk ? from : "",
    to: datesOk ? to : "",
    ...readGuests(get),
    ...readFilters(get),
  };
}

// "kind=cabins&max=120&needs=wifi,pool&rating=4.8"
function readFilters(get: (key: string) => string | null | undefined) {
  const kind = get("kind");
  const max = Number(get("max"));
  const needs = (get("needs") ?? "").split(",");
  const rating = Number(get("rating"));
  return {
    kind: isTripKind(kind) ? kind : ("" as const),
    maxPrice: Number.isInteger(max) && max > 0 && max < 100_000 ? max : 0,
    needs: allNeeds.filter((need) => needs.includes(need)),
    minRating: ratingChoices.includes(rating) ? rating : 0,
  };
}

function readGuests(get: (key: string) => string | null | undefined) {
  const read = (key: GuestGroup, max: number) => {
    const count = Number(get(key));
    return Number.isInteger(count) && count > 0 ? Math.min(count, max) : 0;
  };
  const infants = read("infants", maxInfants);
  const children = read("children", maxGuests - 1);
  const needsAdult = children > 0 || infants > 0;
  const adults = Math.max(read("adults", maxGuests - children), needsAdult ? 1 : 0);
  return { adults, children, infants };
}

// Infants don't take a guest place, so they are not part of this number.
export function countGuests(search: Search) {
  return search.adults + search.children;
}

// "most" is how many adults and children fit.
export function canAdd(search: Search, group: GuestGroup, most = maxGuests) {
  if (group === "infants") return search.infants < maxInfants;
  // The first child also adds an adult, so it needs two free places.
  const places = group === "children" && search.adults === 0 ? 2 : 1;
  return countGuests(search) + places <= most;
}

export function canRemove(search: Search, group: GuestGroup, fewestAdults = 0) {
  if (group === "adults" && search.adults <= fewestAdults) return false;
  // Children and infants can't travel alone, so the last adult stays.
  const isLastAdult = group === "adults" && search.adults === 1;
  if (isLastAdult && (search.children > 0 || search.infants > 0)) return false;
  return search[group] > 0;
}

// Adding a child or an infant first also adds one adult.
export function addGuest(search: Search, group: GuestGroup): Partial<Search> {
  const changes: Partial<Search> = { [group]: search[group] + 1 };
  if (group !== "adults" && search.adults === 0) changes.adults = 1;
  return changes;
}

export function getSearchUrl(search: Search) {
  const params = new URLSearchParams();
  if (search.type !== "all") params.set("type", search.type);
  if (search.where) params.set("where", search.where);
  const filters = new URLSearchParams();
  if (search.kind) filters.set("kind", search.kind);
  if (search.maxPrice) filters.set("max", String(search.maxPrice));
  if (search.needs.length) filters.set("needs", search.needs.join(","));
  if (search.minRating) filters.set("rating", String(search.minRating));
  // A comma is fine in an address, and easier to read than "%2C".
  const filterQuery = filters.toString().replaceAll("%2C", ",");
  const query = [params.toString(), getTripQuery(search), filterQuery].filter(Boolean).join("&");
  return query ? `/search?${query}` : "/search";
}

// Only the dates and guests, such as "from=2027-01-10&to=2027-01-12&adults=2".
export function getTripQuery(search: Search) {
  const params = new URLSearchParams();
  if (search.from && search.to) {
    params.set("from", search.from);
    params.set("to", search.to);
  }
  for (const group of ["adults", "children", "infants"] as const) {
    if (search[group]) params.set(group, String(search[group]));
  }
  return params.toString();
}

// True for /homes/some-home and /hotels/some-hotel.
export const isListingPage = (pathname: string) => /^\/(homes|hotels)\/./.test(pathname);

export function countNights(search: Search) {
  if (!search.from) return 0;
  return Math.round((Date.parse(search.to) - Date.parse(search.from)) / 86_400_000);
}

// The calendar works with Date objects and the page address with text like
// "2027-01-10". These two functions convert between them.
export const toDate = (text: string) => (text ? new Date(`${text}T00:00`) : undefined);
export const toText = (date?: Date) =>
  date
    ? [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, "0"))
        .join("-")
    : "";

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const longDate = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export const formatDay = (day: string) => longDate.format(new Date(day)); // "January 3"

export function formatDates(search: Search) {
  if (!search.from) return "";
  const from = shortDate.format(new Date(search.from));
  return search.to ? `${from} – ${shortDate.format(new Date(search.to))}` : from;
}

export function formatGuests(search: Search) {
  const guests = countGuests(search);
  if (!guests) return "";
  const parts = [guests === 1 ? "1 guest" : `${guests} guests`];
  if (search.infants) parts.push(search.infants === 1 ? "1 infant" : `${search.infants} infants`);
  return parts.join(", ");
}
