"use server";

import { findRoom, getPrice, isFree } from "@/lib/booking";
import { fewestToCompare, mostToCompare, type ComparedPlace, type Verdict } from "@/lib/compare";
import { getListingUrl, getPhotoUrl, getShortName } from "@/lib/listings";
import { toFacts } from "@/lib/place-facts";
import { getPlacesById, isListingId } from "@/lib/places";
import { getIp, isAllowed } from "@/lib/rate-limit";
import { countGuests, countNights, formatDates, formatGuests, getTripQuery, readSearch, type Search } from "@/lib/search";
import { comparePlaces, isHelperReady } from "@/lib/trip-ai";
import { mayUseAI } from "@/lib/visitor";
import { maxSentence, mentionsMoney } from "@/lib/wishes";
import type { Listing } from "@/types";

// The table. "trip" is the dates and guests, such as "from=2027-01-10&to=2027-01-12&adults=2".
export async function loadComparison(ids: string[], trip: string): Promise<ComparedPlace[]> {
  if (!(await isAllowed({ name: "compare", who: await getIp(), max: 60, minutes: 1 }))) return [];
  const search = readTrip(trip);
  return (await getPlaces(ids)).map((listing) => toCompared(listing, search));
}

type Opinion = { verdict: Verdict; problem?: undefined } | { verdict?: undefined; problem: string };

// The AI reads what the guest wants and says which place fits best.
export async function askWhichFits(ids: string[], trip: string, message: string): Promise<Opinion> {
  const wish = typeof message === "string" ? message.trim() : "";
  if (!wish) return { problem: "Tell me who is coming and what you need." };
  if (wish.length > maxSentence) return { problem: `Please keep it under ${maxSentence} letters.` };
  if (!isHelperReady) return { problem: "The AI isn't connected yet. README.md explains how to add a free Gemini key." };
  if (!(await mayUseAI())) return { problem: "The AI isn't available in your country. The table below is still right." };
  // Shares its limit with the trip helper, because both use the same free key.
  const who = await getIp();
  if (!(await isAllowed({ name: "helper", who, max: 10, minutes: 1 }, { name: "helper-day", who, max: 150, minutes: 1440 }))) {
    return { problem: "That's a lot of questions. Please wait a minute." };
  }

  try {
    const search = readTrip(trip);
    const places = await getPlaces(ids);
    if (places.length < fewestToCompare) return { problem: "Pick at least 2 places to compare." };
    const verdict = await comparePlaces({
      wish,
      dates: formatDates(search),
      guests: countGuests(search) ? formatGuests(search) : "",
      places: places.map((listing) => {
        const { perNight, nights, total, isFree } = toCompared(listing, search);
        const price = { perNight, nights, totalWithCleaning: nights ? total : undefined };
        const mostGuests = listing.type === "hotel" ? Math.max(...listing.rooms.map((room) => room.guests)) : listing.guests;
        return {
          id: listing.id,
          ...toFacts(listing),
          mostGuests,
          priceForThisGuest: price,
          freeOnTheirDates: nights ? isFree : undefined,
        };
      }),
    }, countGuests(search));
    // Someone who names a price always gets to see the real one.
    if (mentionsMoney(wish) && !verdict.asked.includes("price")) verdict.asked = ["price", ...verdict.asked];
    return { verdict };
  } catch {
    return { problem: "The AI can't answer right now. Please try again in a minute. The table below is still right." };
  }
}

async function getPlaces(ids: unknown) {
  const wanted = Array.isArray(ids) ? [...new Set(ids.filter(isListingId))].slice(0, mostToCompare) : [];
  return getPlacesById(wanted);
}

function readTrip(trip: unknown) {
  const params = new URLSearchParams(typeof trip === "string" ? trip.slice(0, 200) : "");
  return readSearch((key) => params.get(key));
}

const count = (number: number, noun: string) => `${number} ${noun}${number === 1 ? "" : "s"}`;

function toCompared(listing: Listing, search: Search): ComparedPlace {
  const { from, to } = search;
  const nights = countNights(search);
  const guests = countGuests(search) || 1;
  const trip = getTripQuery(search);
  // The cheapest room that is free and big enough, or else the first one.
  const freeRoom = listing.type === "hotel" ? findRoom(listing, guests, from, to) : undefined;
  const room = listing.type === "hotel" ? (freeRoom ?? listing.rooms[0]) : undefined;
  const { perNight, total } = getPrice(listing, nights, room);
  return {
    id: listing.id,
    type: listing.type,
    name: getShortName(listing),
    title: listing.title,
    url: trip ? `${getListingUrl(listing)}?${trip}` : getListingUrl(listing),
    photoUrl: getPhotoUrl(listing.photos[0]),
    photoAlt: listing.photos[0].alt,
    perNight,
    nights,
    total: nights ? total : 0,
    isFree: listing.type === "hotel" ? Boolean(freeRoom) : !nights || isFree(listing, from, to),
    rating: listing.rating,
    reviewCount: listing.reviewCount,
    guests: listing.type === "hotel" ? (room?.guests ?? 0) : listing.guests,
    beds:
      listing.type === "hotel"
        ? (room?.beds ?? "")
        : `${count(listing.bedrooms, "bedroom")}, ${count(listing.beds, "bed")}`,
    amenities: listing.amenities,
  };
}
