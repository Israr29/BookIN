"use server";

import { findRoom, getPrice } from "@/lib/booking";
import { getListingUrl, getPhotoUrl, getShortName } from "@/lib/listings";
import { getOrder } from "@/lib/nearby";
import { toFacts } from "@/lib/place-facts";
import { findPlaces, getDestinations, getPlacesById, isListingId, type Filters } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { getIp, isAllowed } from "@/lib/rate-limit";
import { countGuests, countNights, getTripQuery } from "@/lib/search";
import { HelperError, isHelperReady, readMessage, writeReply, type Answer, type Findings, type Line } from "@/lib/trip-ai";
import { getVisitor, mayUseAI } from "@/lib/visitor";
import { amenityNames, checkWishes, findQuote, getChips, hasBeds, hasImpossiblePrice, hasPrice, maxSentence, mentionsMoney, type Chip, type Wishes } from "@/lib/wishes";
import type { Listing } from "@/types";

const pageSize = 5;

export type Match = {
  id: string;
  name: string;
  title: string;
  url: string;
  room: string; // the hotel room that fits, such as "Twin room, 2 single beds"
  photo: { url: string; alt: string };
  rating: number;
  perNight: number;
  cleaningFee: number;
  nights: number; // 0 when we don't know them yet
  total: number;
  quote: string; // the sentence in the description that has a wished word
};

export type HelperReply = {
  text: string;
  wishes: Wishes | null; // null when nothing was searched
  chips: Chip[];
  matches: Match[];
  total: number;
  ideas: (Chip & { total: number })[]; // what does match when nothing fits everything
  canRetry?: boolean; // the answer didn't come, so the guest may send the same message again
};

const say = (text: string): HelperReply => ({ text, wishes: null, chips: [], matches: [], total: 0, ideas: [] });

const getToday = () => new Date().toISOString().slice(0, 10);

export type ChatSoFar = {
  lines: Line[];
  wishes: Wishes | null; // the search so far, so "with a pool" can add to it
  shown: string[]; // ids of the places on the screen, so "does the first one have a pool" works
};

// The guest wrote a message.
export async function askHelper(message: string, before: ChatSoFar): Promise<HelperReply> {
  const sentence = typeof message === "string" ? message.trim() : "";
  if (!sentence) return say("Tell me what kind of place you want.");
  if (sentence.length > maxSentence) return say(`Please keep it under ${maxSentence} letters.`);
  if (!isHelperReady) return say("The trip helper isn't connected yet. README.md explains how to add a free Gemini key.");
  if (!(await mayUseAI())) return say("The trip helper isn't available in your country. Please use the search bar.");
  if (!(await mayAsk())) return say("That's a lot of messages. Please wait a minute, or use the search bar.");

  const names = await getPlaceNames();
  const today = getToday();
  const old = before?.wishes ? checkWishes(before.wishes, names, today) : null;
  const chat = readLines(before?.lines);
  let answer: Answer;
  try {
    const shown = await getPlacesById(readIds(before?.shown));
    answer = await readMessage({ message: sentence, chat, filters: old, places: shown.map(toFacts) }, names, today);
  } catch (error) {
    // 429 is Google's number for "too many questions".
    const isFull = error instanceof HelperError && error.message.startsWith("429");
    const text = isFull
      ? "The free AI has no questions left for the moment, so I didn't search. Please try again in a minute, or use the search bar."
      : `The AI can't answer right now, so I didn't search. ${old ? "Your earlier search is still here. " : ""}Please try again, or use the search bar.`;
    return { ...say(text), canRetry: true };
  }
  if (answer.intent !== "search") return say(String(answer.reply).trim());

  const notes: string[] = [];
  const wishes = checkWishes(answer, names, today);
  let canSearch = true;

  // The AI must not make up a limit, and it can't know today's exchange rates.
  const isOtherMoney = typeof answer.currency === "string" && answer.currency !== "" && answer.currency.toUpperCase() !== "USD";
  const priceNotes = new Set<string>();
  for (const limit of ["maxPrice", "minPrice"] as const) {
    if (!wishes[limit] || wishes[limit] === old?.[limit]) continue;
    if (!hasPrice(sentence, wishes[limit])) {
      wishes[limit] = 0;
      if (mentionsMoney(sentence)) priceNotes.add("I'm not sure which price you mean, so I didn't use it. Please write it as a number, such as $150.");
    } else if (isOtherMoney) {
      wishes[limit] = 0;
      priceNotes.add("Prices on BookIN are in US dollars, so I didn't use your limit. Please tell me your limit in dollars.");
    }
  }
  notes.push(...priceNotes);
  const limit = wishes.maxPrice || wishes.minPrice;
  if (limit && wishes.priceFor === "stay" && !countNights(wishes) && !wishes.nights) {
    notes.push(`Is $${limit} for the whole stay? Then please tell me how many nights.`);
    canSearch = false;
  }
  if ((answer.from || answer.to) && !wishes.from) {
    notes.push("I couldn't use those dates, so these places may be taken. They must be in the future, with a check-in and a checkout day.");
  }
  // Only repeat a place name that the guest really typed.
  const missing = typeof answer.unknownPlace === "string" ? answer.unknownPlace.trim() : "";
  if (missing && sentence.toLowerCase().includes(missing.toLowerCase())) {
    notes.push(`BookIN has no places in ${missing} yet.`);
    if (!wishes.places.length) canSearch = false;
  }

  if (!canSearch) {
    const chips = getChips(wishes);
    const text = await tell({ message: sentence, chat, understood: chips.map((chip) => chip.label), notes, found: null, places: [] }, notes.join(" "));
    return { ...say(text), wishes, chips };
  }
  return search(wishes, notes, sentence, chat);
}

// The guest took a wish away. The filters are already clear, so the AI only writes
// the reply.
export async function searchWithout(wishes: Wishes, label: string, lines: Line[]): Promise<HelperReply> {
  if (!(await maySearch())) return say("That's a lot of searches. Please wait a minute.");
  const message = typeof label === "string" ? label.slice(0, maxSentence) : "";
  return search(checkWishes(wishes, await getPlaceNames(), getToday()), [], message, readLines(lines));
}

// The next cards of the same search.
export async function getMoreMatches(wishes: Wishes, skip: number): Promise<Match[]> {
  if (!(await maySearch())) return [];
  const start = Number.isInteger(skip) && skip > 0 ? Math.min(skip, 10_000) : 0;
  const checked = checkWishes(wishes, await getPlaceNames(), getToday());
  const { listings } = await findPlaces({ ...toFilters(checked), ...getOrder(await getVisitor()) }, pageSize, start);
  return listings.map((listing) => toMatch(listing, checked));
}

async function mayAsk() {
  const who = await getIp();
  return isAllowed({ name: "helper", who, max: 10, minutes: 1 }, { name: "helper-day", who, max: 150, minutes: 1440 });
}

const maySearch = async () => isAllowed({ name: "helper-search", who: await getIp(), max: 60, minutes: 1 });

// The browser sends the chat back to us, so we check it like everything else.
function readLines(lines: unknown): Line[] {
  if (!Array.isArray(lines)) return [];
  return lines
    .slice(-8)
    .filter((line) => typeof line?.text === "string" && (line.from === "guest" || line.from === "helper"))
    .map((line) => ({ from: line.from, text: line.text.slice(0, 700) }));
}

const readIds = (ids: unknown) => (Array.isArray(ids) ? ids.filter(isListingId).slice(0, 10) : []);

// The AI writes the reply. When it can't, our own short sentence takes over, so
// guests still see their results.
async function tell(findings: Findings, plain: string) {
  if (!isHelperReady || !(await mayUseAI())) return plain;
  try {
    return (await writeReply(findings)).trim();
  } catch {
    return plain;
  }
}

async function search(wishes: Wishes, notes: string[], message: string, chat: Line[]): Promise<HelperReply> {
  const chips = getChips(wishes);
  const understood = chips.map((chip) => chip.label);
  try {
    const order = getOrder(await getVisitor());
    // Two price limits that can't both be true. The guest decides which one stays.
    if (hasImpossiblePrice(wishes)) {
      const choices = await Promise.all(
        chips
          .filter((chip) => !hasImpossiblePrice(chip.without))
          .map(async (chip) => ({ ...chip, total: (await findPlaces({ ...toFilters(chip.without), ...order }, 1)).total })),
      );
      const question = `No place can cost at least $${wishes.minPrice} and at most $${wishes.maxPrice}. Which of the two should I leave out?`;
      const text = await tell({ message, chat, understood, notes: [...notes, question], found: null, places: [] }, [...notes, question].join(" "));
      return { text, wishes, chips, matches: [], total: 0, ideas: choices };
    }

    const { listings, total, ignoresMinPrice } = await findPlaces({ ...toFilters(wishes), ...order }, pageSize);
    if (ignoresMinPrice) {
      return search({ ...wishes, minPrice: 0 }, [...notes, "I can't search by a lowest price yet, so some of these cost less."], message, chat);
    }
    if (total > 0) {
      const matches = listings.map((listing) => toMatch(listing, wishes));
      const places = listings.map((listing, index) => ({
        ...toFacts(listing),
        fittingRoom: matches[index].room || undefined,
        priceForThisGuest: { perNight: matches[index].perNight, nights: matches[index].nights, totalWithCleaning: matches[index].nights ? matches[index].total : undefined },
      }));
      if (wishes.bedKind && wishes.type !== "hotels") notes.push("Only hotels say which kind of beds they have, so homes are not in this list.");
      const plain = [...notes, describe(total, wishes)].join(" ");
      const text = await tell({ message, chat, understood, notes, found: total, places }, plain);
      return { text, wishes, chips, matches, total, ideas: [] };
    }

    // Nothing fits everything. Find out which single wish is in the way.
    const ideas = await Promise.all(
      chips.map(async (chip) => ({ ...chip, total: (await findPlaces({ ...toFilters(chip.without), ...order }, 1)).total })),
    );
    const useful = ideas.filter((idea) => idea.total > 0).slice(0, 4);
    const plain = useful.length
      ? "Nothing on BookIN matches all of that. It works if you leave one thing out:"
      : "Nothing on BookIN matches that. Try fewer wishes.";
    const worksWithout = useful.map((idea) => ({ wish: idea.label, found: idea.total }));
    const text = await tell({ message, chat, understood, notes, found: 0, places: [], worksWithout }, [...notes, plain].join(" "));
    return { text, wishes, chips, matches: [], total: 0, ideas: useful };
  } catch (error) {
    reportProblem("The trip helper could not search", error);
    return { ...say("I couldn't load the places, so I don't know yet what fits. Please try again in a minute."), canRetry: true };
  }
}

// Our own sentence, for when the AI is busy.
function describe(total: number, wishes: Wishes) {
  const noun = { all: "place", homes: "home", hotels: "hotel" }[wishes.type];
  const dates = wishes.from ? "" : " Tell me your dates and I'll check what is free.";
  return `I found ${total} ${total === 1 ? noun : `${noun}s`}.${dates}`;
}

function toFilters(wishes: Wishes): Filters {
  return {
    type: ({ all: undefined, homes: "home", hotels: "hotel" } as const)[wishes.type],
    from: wishes.from,
    to: wishes.to,
    guests: countGuests(wishes),
    propertyTypes: wishes.propertyTypes.length ? wishes.propertyTypes : undefined,
    inPlaces: wishes.places.length ? wishes.places : undefined,
    bedrooms: wishes.bedrooms > 1 ? wishes.bedrooms : undefined, // every place has at least one
    bedKind: wishes.bedKind || undefined,
    beds: wishes.beds || undefined,
    maxPrice: wishes.maxPrice || undefined,
    minPrice: wishes.minPrice || undefined,
    priceNights: (wishes.maxPrice || wishes.minPrice) && wishes.priceFor === "stay" ? countNights(wishes) || wishes.nights || undefined : undefined,
    amenityGroups: wishes.amenities.length ? wishes.amenities.map((key) => amenityNames[key]) : undefined,
    wordGroups: wishes.words.length ? wishes.words : undefined,
    sortBy: wishes.sortBy || undefined,
  };
}

function toMatch(listing: Listing, wishes: Wishes): Match {
  const nights = countNights(wishes) || wishes.nights;
  // The room that fits, so the price we show belongs to it.
  const room =
    listing.type === "hotel"
      ? findRoom(
          { ...listing, rooms: listing.rooms.filter((item) => hasBeds(item, wishes)) },
          countGuests(wishes), wishes.from, wishes.to,
        )
      : undefined;
  const price = getPrice(listing, nights, room);
  const query = new URLSearchParams(getTripQuery(wishes));
  // Opens the hotel with this room already picked.
  if (room) query.set("room", room.id);
  const [photo] = listing.photos;
  return {
    id: listing.id,
    name: getShortName(listing),
    title: listing.type === "home" ? listing.title : `${listing.city}, ${listing.country}`,
    url: query.size ? `${getListingUrl(listing)}?${query}` : getListingUrl(listing),
    room: room ? `${room.name}, ${room.beds}` : "",
    photo: { url: getPhotoUrl(photo), alt: photo.alt },
    rating: listing.rating,
    perNight: price.perNight,
    cleaningFee: price.cleaningFee,
    nights,
    total: price.total,
    quote: findQuote(listing.description, wishes.words.flat()) ?? "",
  };
}

async function getPlaceNames() {
  const destinations = await getDestinations();
  return [...new Set(destinations.flatMap(({ city, country }) => [city, country]))];
}
