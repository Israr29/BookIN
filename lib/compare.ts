import { money } from "@/lib/listings";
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
  asked: AskedFact[]; // what else they want to know, such as the price
};

// What a guest can ask about besides the amenities. The page shows these from our own data
// next to the AI's text, so a price is never the AI's own.
export const askedFacts = ["price", "total", "rating", "guests", "dates"] as const;
export type AskedFact = (typeof askedFacts)[number];

export function getAskedFacts(place: Omit<ComparedPlace, keyof PickedPlace>, asked: AskedFact[]) {
  const texts: Record<AskedFact, string> = {
    price: `${money(place.perNight)} a night`,
    total: place.nights ? `${money(place.total)} for ${place.nights === 1 ? "1 night" : `${place.nights} nights`}` : `${money(place.perNight)} a night`,
    rating: `Rated ${place.rating.toFixed(2)}`,
    guests: place.guests === 1 ? "Room for 1 guest" : `Room for ${place.guests} guests`,
    dates: place.nights ? (place.isFree ? "Free on your dates" : "Not free on your dates") : "Pick dates to see if it is free",
  };
  return [...new Set(askedFacts.filter((fact) => asked.includes(fact)).map((fact) => texts[fact]))];
}

export type AmenityRow = { name: string; has: boolean[]; isWanted: boolean };

export const firstAmenities = 7; // the rest opens with a button

// The amenities, with the ones that help to choose first: what the guest asked for, then
// what only some of the places have, then what they all have. The places take turns, so the
// first rows don't only show what one of them offers.
export function getAmenityRows(places: Pick<ComparedPlace, "amenities">[], wanted: string[] = []): AmenityRow[] {
  const names = [...new Set(places.flatMap((place) => place.amenities))];
  const rows = names.map((name) => ({
    name,
    has: places.map((place) => place.amenities.includes(name)),
    isWanted: wanted.includes(name),
  }));
  const count = ({ has }: AmenityRow) => has.filter(Boolean).length;
  const inTurns = (list: AmenityRow[]) => {
    const turns = places.map(() => 0); // how many rows each place has had
    const sorted = list
      .sort((a, b) => count(b) - count(a)) // two of three says more than one of three
      .map((row) => {
        const place = row.has.indexOf(true);
        return { row, place, turn: turns[place]++ };
      });
    return sorted.sort((a, b) => a.turn - b.turn || a.place - b.place).map(({ row }) => row);
  };
  return [
    ...inTurns(rows.filter((row) => row.isWanted)),
    ...inTurns(rows.filter((row) => !row.isWanted && count(row) < places.length)),
    ...inTurns(rows.filter((row) => !row.isWanted && count(row) === places.length)),
  ];
}

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

type Candidate = { id: string; amenities: string[]; mostGuests: number; freeOnTheirDates?: boolean };

// The AI's answer comes from outside, so nothing in it is used unchecked. Returns null
// when a part is missing or about another place. "guests" is the number in the search, for
// when the guest didn't write one.
export function readVerdict(answer: Record<string, unknown>, places: Candidate[], guests: number): Verdict | null {
  const { best, notes, wanted, people, asked } = answer;
  const chosen = places.find((place) => place.id === best);
  if (!chosen || !Array.isArray(notes)) return null;

  // We count the places ourselves, because the AI isn't good at that.
  const count = typeof people === "number" && people > 0 ? people : guests;
  const hasRoom = places.some((place) => place.mostGuests >= count);
  if (hasRoom && chosen.mostGuests < count) return null;
  // Neither is a taken place the best one, while another place that is big enough is free.
  const isFree = (place: Candidate) => place.freeOnTheirDates !== false;
  if (hasRoom && !isFree(chosen) && places.some((place) => place.mostGuests >= count && isFree(place))) return null;
  const bestId = hasRoom ? chosen.id : "";

  const texts: Record<string, string> = {};
  for (const { id } of places) {
    const text = notes.find((note) => note?.place === id)?.text;
    if (!isText(text) || text.length > 300) return null;
    texts[id] = text.trim();
  }
  const known = new Set(places.flatMap((place) => place.amenities));
  const names = Array.isArray(wanted) ? wanted.filter((name) => known.has(name)) : [];
  const facts = askedFacts.filter((fact) => Array.isArray(asked) && asked.includes(fact));
  return { bestId, notes: texts, wanted: names, asked: facts };
}
