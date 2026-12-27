import type { Listing } from "@/types";

// Comparing places side by side. components/compare-window.tsx shows it.

export const fewestToCompare = 2;
export const mostToCompare = 3;

// A place that someone ticked on the search page.
export type PickedPlace = { id: string; name: string; photoUrl: string; photoAlt: string };

export type ComparedPlace = PickedPlace & {
  type: Listing["type"];
  title: string;
  url: string;
  perNight: number;
  nights: number; // 0 without dates
  total: number; // for all nights, with the cleaning fee
  isFree: boolean; // on the chosen dates
  rating: number;
  reviewCount: number;
  guests: number;
  beds: string; // "3 bedrooms, 4 beds", or the beds in a hotel room
  amenities: string[];
};

// What the AI says about the places.
export type Verdict = {
  bestId: string; // "" when none of them has room for everyone
  notes: Record<string, string>; // one short text for each place
  wanted: string[]; // the amenities that the guest asked for
};

export type AmenityRow = { name: string; has: boolean[]; isWanted: boolean };

const mostAmenities = 7;

// The amenities that help to choose: first what the guest asked for, then what only some
// of the places have, then what they all have.
export function getAmenityRows(places: Pick<ComparedPlace, "amenities">[], wanted: string[] = []): AmenityRow[] {
  const names = [...new Set(places.flatMap((place) => place.amenities))];
  const rows = names.map((name) => ({
    name,
    has: places.map((place) => place.amenities.includes(name)),
    isWanted: wanted.includes(name),
  }));
  const getRank = ({ has, isWanted }: AmenityRow) => {
    if (isWanted) return 0;
    const count = has.filter(Boolean).length;
    if (count === has.length) return 4;
    return places.length - count; // two of three says more than one of three
  };
  return rows.sort((a, b) => getRank(a) - getRank(b)).slice(0, mostAmenities);
}

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

type Candidate = { id: string; amenities: string[]; mostGuests: number };

// The AI's answer comes from outside, so nothing in it is used unchecked. Returns null
// when a part is missing or about another place. "guests" is the number in the search, for
// when the guest didn't write one.
export function readVerdict(answer: Record<string, unknown>, places: Candidate[], guests: number): Verdict | null {
  const { best, notes, wanted, people } = answer;
  const chosen = places.find((place) => place.id === best);
  if (!chosen || !Array.isArray(notes)) return null;

  // We count the places ourselves, because the AI isn't good at that.
  const count = typeof people === "number" && people > 0 ? people : guests;
  const hasRoom = places.some((place) => place.mostGuests >= count);
  if (hasRoom && chosen.mostGuests < count) return null;
  const bestId = hasRoom ? chosen.id : "";

  const texts: Record<string, string> = {};
  for (const { id } of places) {
    const text = notes.find((note) => note?.place === id)?.text;
    if (!isText(text) || text.length > 300) return null;
    texts[id] = text.trim();
  }
  const known = new Set(places.flatMap((place) => place.amenities));
  const names = Array.isArray(wanted) ? wanted.filter((name) => known.has(name)) : [];
  return { bestId, notes: texts, wanted: names };
}
