import { plainDigits, readAmounts } from "@/lib/amounts";
import { emptySearch, formatDates, formatGuests, maxGuests, maxInfants, readSearch, type Search } from "@/lib/search";
import type { Home, Room } from "@/types";

// What the trip helper understood from a guest's sentence. The AI fills this in,
// and checkWishes() below makes sure that nothing else gets through.
export type Wishes = Search & {
  places: string[]; // cities and countries we really have, instead of "where"
  propertyTypes: Home["propertyType"][];
  bedrooms: number;
  beds: number; // how many beds, 0 means any
  bedKind: "" | BedKind;
  maxPrice: number; // US dollars, 0 means no limit
  minPrice: number; // the same for "over $150"
  priceFor: "night" | "stay"; // "stay" is the whole trip with cleaning
  nights: number; // when they said "3 nights" but no dates
  amenities: AmenityKey[];
  words: string[][]; // [["quiet", "calm"]]: what they asked for first, then words that mean the same
  sortBy: "" | SortKey;
};

// How each order is described on its button.
export const sortNames = {
  price: "Lowest price first",
  rating: "Best rated first",
  value: "Best rating for the price first",
};
export type SortKey = keyof typeof sortNames;
export const sortKeys = Object.keys(sortNames) as SortKey[];

// The left side is what the AI may pick. The right side is how our database
// writes it. Any one of the names is enough.
export const amenityNames = {
  wifi: ["Wifi"],
  kitchen: ["Kitchen"],
  "air conditioning": ["Air conditioning"],
  heating: ["Heating", "Wood stove", "Fireplace"],
  parking: ["Free parking"],
  washer: ["Washer", "Laundry"],
  pool: ["Pool"],
  garden: ["Garden"],
  breakfast: ["Breakfast"],
  lift: ["Lift"],
  fireplace: ["Fireplace", "Wood stove"],
  "backup power": ["Backup power"],
  restaurant: ["Restaurant"],
  gym: ["Gym"],
  bar: ["Bar"],
  "mountain view": ["Mountain view"],
  "lake view": ["Lake view"],
  desk: ["Desk"],
  beach: ["Beach nearby", "Beach access"],
  "hiking trails": ["Hiking trails"],
  barbecue: ["Barbecue"],
  "pets allowed": ["Pets allowed"],
  "airport ride": ["Airport shuttle", "Airport pickup"],
  bikes: ["Bikes"],
} satisfies Record<string, string[]>;

export type AmenityKey = keyof typeof amenityNames;
export const amenityKeys = Object.keys(amenityNames) as AmenityKey[];
export const propertyTypes: Home["propertyType"][] = ["Cabin", "Cottage", "Villa", "House", "Apartment"];

// The kinds of bed that our hotel rooms name.
export const bedKinds = ["single", "double", "queen", "king", "sofa"] as const;
export type BedKind = (typeof bedKinds)[number];

// Counts beds in a text such as "1 king bed, 2 single beds". The database does the
// same in find_listings.
export function hasBeds(room: Room, { beds, bedKind }: Pick<Wishes, "beds" | "bedKind">) {
  if (!beds && !bedKind) return true;
  const found = [...room.beds.matchAll(new RegExp(`(\\d+) ${bedKind}`, "g"))];
  return found.reduce((sum, [, count]) => sum + Number(count), 0) >= Math.max(beds, 1);
}

export const maxSentence = 300; // letters in one message
const maxNights = 60;

export const emptyWishes: Wishes = {
  ...emptySearch,
  places: [], propertyTypes: [], bedrooms: 0, beds: 0, bedKind: "", maxPrice: 0, minPrice: 0, priceFor: "night", nights: 0,
  amenities: [], words: [], sortBy: "",
};

const toList = (value: unknown) => (Array.isArray(value) ? value : []);

function toNumber(value: unknown, max: number) {
  return Number.isInteger(value) && (value as number) > 0 ? Math.min(value as number, max) : 0;
}

// Keeps only the values we know, each one once.
function pick<Item extends string>(value: unknown, known: readonly Item[], max: number) {
  const list = toList(value);
  return known.filter((item) => list.includes(item)).slice(0, max);
}

function addDays(day: string, count: number) {
  const date = new Date(`${day}T00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

// True for real days only, so not for 2027-02-31.
function isDay(value: unknown): value is string {
  return typeof value === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value;
}

function readDates(raw: Record<string, unknown>, nights: number, today: string) {
  const from = isDay(raw.from) && raw.from >= today && raw.from <= addDays(today, 730) ? raw.from : "";
  if (!from) return { from: "", to: "" };
  const to = isDay(raw.to) ? raw.to : nights ? addDays(from, nights) : "";
  return to > from && to <= addDays(from, maxNights) ? { from, to } : { from: "", to: "" };
}

function readWords(value: unknown) {
  return toList(value)
    .map((group) =>
      toList(group)
        .filter((word): word is string => typeof word === "string")
        .map((word) => word.trim().toLowerCase())
        .filter((word) => /^[\p{L}\p{M}][\p{L}\p{M} '-]{1,29}$/u.test(word))
        .slice(0, 5),
    )
    .filter((group) => group.length > 0)
    .slice(0, 3);
}

// Checks every value from the AI or the browser. Neither is trusted: a wrong or
// made-up value is dropped here and never reaches the database.
export function checkWishes(value: unknown, knownPlaces: string[], today: string): Wishes {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const nights = toNumber(raw.nights, maxNights);
  const { from, to } = readDates(raw, nights, today);
  const guests = {
    adults: toNumber(raw.adults, maxGuests),
    children: toNumber(raw.children, maxGuests),
    infants: toNumber(raw.infants, maxInfants),
  };
  // The same guest rules as the search bar.
  const search = readSearch((key) => String({ type: raw.type, from, to, ...guests }[key] ?? ""));
  return {
    ...search,
    places: pick(raw.places, knownPlaces, 20),
    propertyTypes: pick(raw.propertyTypes, propertyTypes, 5),
    bedrooms: toNumber(raw.bedrooms, 10),
    beds: toNumber(raw.beds, 20),
    bedKind: bedKinds.find((kind) => kind === raw.bedKind) ?? "",
    maxPrice: toNumber(Math.floor(Number(raw.maxPrice)), 100_000),
    minPrice: toNumber(Math.ceil(Number(raw.minPrice)), 100_000),
    priceFor: raw.priceFor === "stay" ? "stay" : "night",
    nights: from ? 0 : nights,
    amenities: pick(raw.amenities, amenityKeys, 6),
    words: readWords(raw.words),
    sortBy: sortKeys.find((key) => key === raw.sortBy) ?? "",
  };
}

// Every number in a text, whatever it is about. "1.5k" is 1500.
const readNumbers = (text: string) =>
  Array.from(plainDigits(text).matchAll(/(\d+(?:\.\d+)?)\s*(k\b)?/gi), ([, number, k]) => Number(number) * (k ? 1000 : 1));

const smallestLoosePrice = 10; // "120" alone can be a price. "4" alone is more often the guests

// The amounts in a sentence that can be a price: not the guests, the nights or a date.
const readPrices = (sentence: string) =>
  readAmounts(sentence).filter(
    ({ value, isMoney, isLimit, isCount, isPercent }) =>
      !isPercent && (isMoney || (!isCount && (isLimit || (value >= smallestLoosePrice && !(value >= 2024 && value <= 2035))))),
  );

// True when the guest really wrote this price, such as "$1,500" or "two hundred dollars". In
// "2 guests, fair price" nobody gave a limit, so the AI can't add one.
export function hasPrice(sentence: string, price: number) {
  return readPrices(sentence).some(({ value }) => Math.floor(value) === price);
}

// True when a guest talks about an amount of money, even if we can't tell which one.
export const mentionsMoney = (sentence: string) => readAmounts(sentence).some((amount) => amount.isMoney);

// The prices in what we gave the AI: in sentences, and in data such as "perNight":58.
function readKnownPrices(source: string) {
  const data = source.matchAll(/"[^"]*(?:price[^"]*|night|total[^"]*|fee|cost)":\s*(\d+(?:\.\d+)?)/gi);
  const prices = Array.from(data, ([, number]) => Number(number));
  return [...prices, ...readAmounts(source).filter((amount) => amount.isMoney || amount.isLimit).map(({ value }) => value)];
}

// Checks what the AI wrote. Every price, rating or date must come from what we gave it. It
// may round 4.92 to 4.9, and count to five by itself, but never when it is about money.
export function hasOnlyKnownNumbers(text: string, source: string) {
  const known = readNumbers(source);
  const knownPrices = readKnownPrices(source);
  const knownPercents = readAmounts(source).filter((amount) => amount.isPercent).map(({ value }) => value);
  const amounts = readAmounts(text);
  if (amounts.some(({ value, isMoney }) => isMoney && !knownPrices.includes(value))) return false;
  if (amounts.some(({ value, isPercent }) => isPercent && !knownPercents.includes(value))) return false;

  return readNumbers(text).every((number) => {
    if (Number.isInteger(number) && number <= 5) return true;
    const decimals = String(number).split(".")[1]?.length ?? 0;
    return known.some((item) => item === number || (decimals > 0 && Number(item.toFixed(decimals)) === number));
  });
}

// "Under $50 and over $150" can never be true for one place.
export const hasImpossiblePrice = ({ minPrice, maxPrice }: Pick<Wishes, "minPrice" | "maxPrice">) =>
  minPrice > 0 && maxPrice > 0 && minPrice > maxPrice;

export type Chip = { label: string; without: Wishes };

const list = new Intl.ListFormat("en", { type: "disjunction" });
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

// One small button for each wish, so guests see exactly what was understood and
// can take one away. "without" is the same search minus that wish.
export function getChips(wishes: Wishes): Chip[] {
  const chips: Chip[] = [];
  const add = (label: string, changes: Partial<Wishes>) =>
    chips.push({ label, without: { ...wishes, ...changes } });

  if (wishes.type !== "all") add(capital(wishes.type), { type: "all" });
  if (wishes.propertyTypes.length) add(list.format(wishes.propertyTypes), { propertyTypes: [] });
  if (wishes.places.length) {
    const names = wishes.places.slice(0, 3);
    const more = wishes.places.length - names.length;
    add(more ? `${names.join(", ")} and ${more} more` : list.format(names), { places: [] });
  }
  if (wishes.from) add(formatDates(wishes), { from: "", to: "" });
  if (wishes.nights) add(wishes.nights === 1 ? "1 night" : `${wishes.nights} nights`, { nights: 0 });
  if (wishes.adults) add(formatGuests(wishes), { adults: 0, children: 0, infants: 0 });
  if (wishes.bedrooms) add(wishes.bedrooms === 1 ? "1 bedroom" : `${wishes.bedrooms}+ bedrooms`, { bedrooms: 0 });
  if (wishes.beds || wishes.bedKind) {
    const kind = wishes.bedKind ? `${wishes.bedKind} ` : "";
    const count = wishes.beds || 1;
    add(`${count} ${kind}${count === 1 ? "bed" : "beds"}`, { beds: 0, bedKind: "" });
  }
  const price = (amount: number) => `$${amount.toLocaleString("en-US")} ${wishes.priceFor === "stay" ? "in total" : "a night"}`;
  if (wishes.minPrice) add(`From ${price(wishes.minPrice)}`, { minPrice: 0 });
  if (wishes.maxPrice) add(`Up to ${price(wishes.maxPrice)}`, { maxPrice: 0 });
  for (const key of wishes.amenities) {
    add(capital(key), { amenities: wishes.amenities.filter((item) => item !== key) });
  }
  for (const group of wishes.words) {
    add(`“${group[0]}”`, { words: wishes.words.filter((item) => item !== group) });
  }
  if (wishes.sortBy) add(sortNames[wishes.sortBy], { sortBy: "" });
  return chips;
}

// The sentence of a description that has one of the words, to show as proof.
// readWords() only lets letters, spaces, ' and - through, so they are safe in a pattern.
export function findQuote(text: string, words: string[]) {
  return text.split(/(?<=[.!?])\s+/).find((sentence) =>
    words.some((word) => ` ${sentence.toLowerCase()}`.search(new RegExp(`[^\\p{L}\\p{N}]${word}`, "u")) >= 0),
  );
}
