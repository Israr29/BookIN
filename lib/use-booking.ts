"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";

import { countFreeRooms, findRoom, getCancelDay, getDateProblem, getPrice, isCode, isFree } from "@/lib/booking";
import { countGuests, countNights, getTripQuery, readSearch, toText, type Search } from "@/lib/search";
import type { Listing } from "@/types";

export type Booking = ReturnType<typeof useBooking>;

type Changes = Partial<Search> & { room?: string; code?: string };

// The dates, guests and room live in the page address, such as
// ?from=2027-01-20&to=2027-01-23&adults=2. So does a discount code. Every part of the page reads them
// from there, so they always agree, and a refresh or a shared link keeps them.
// It reads the address, so use it inside <Suspense>.
export function useBooking(listing: Listing) {
  const pathname = usePathname();
  const params = useSearchParams();
  const today = useToday();

  const trip = readTrip(params);
  const guests = countGuests(trip);
  const nights = countNights(trip);

  // The hotel's rooms, with how many are free on the chosen dates.
  const rooms =
    listing.type === "hotel"
      ? listing.rooms.map((item) => ({ ...item, roomsLeft: countFreeRooms(listing, item, trip.from, trip.to) }))
      : [];
  const room =
    listing.type === "hotel"
      ? (rooms.find((item) => item.id === params.get("room") && item.roomsLeft > 0) ??
        rooms.find((item) => item.id === findRoom(listing, guests, trip.from, trip.to)?.id) ??
        rooms.find((item) => item.roomsLeft > 0) ??
        rooms[0])
      : undefined;

  // How many guests fit here at most, and in the chosen room.
  const maxPlaces = listing.type === "home" ? listing.guests : Math.max(...rooms.map((item) => item.guests));
  const places = room?.guests ?? maxPlaces;

  let dateProblem = today && getDateProblem(trip.from, trip.to, today);
  if (dateProblem) {
    // Nothing else matters until the guest picks other dates.
  } else if (trip.from && !isFree(listing, trip.from, trip.to)) {
    dateProblem = "These dates are already booked. Pick other ones.";
  } else if (room?.roomsLeft === 0) dateProblem = "No rooms are free on these dates. Pick other ones.";

  let guestProblem = "";
  if (guests > maxPlaces) guestProblem = `This ${listing.type} fits ${countPeople(maxPlaces)} at most.`;
  else if (guests > places) guestProblem = `This room fits ${countPeople(places)}. Pick a bigger room.`;

  function change(changes: Changes) {
    // Reads the address again, in case it changed since this was drawn.
    const now = new URLSearchParams(window.location.search);
    const query = new URLSearchParams(getTripQuery({ ...readTrip(now), ...changes }));
    const roomId = changes.room ?? now.get("room");
    if (roomId) query.set("room", roomId);
    const code = changes.code ?? readCode(now);
    if (code) query.set("code", code);
    window.history.replaceState(null, "", `${pathname}?${query}`);
  }

  return {
    listing,
    today,
    trip,
    nights,
    rooms,
    room,
    maxPlaces,
    code: readCode(params), // not checked yet, the checkout page does that
    price: getPrice(listing, nights, room),
    dateProblem,
    guestProblem,
    // The last free day follows world time (UTC), because the database does too.
    cancelDay: today && getCancelDay(trip.from, new Date().toISOString().slice(0, 10)),
    change,
  };
}

function readTrip(params: { get: (key: string) => string | null }): Search {
  const search = readSearch((key) => params.get(key));
  return { ...search, adults: Math.max(search.adults, 1) }; // someone has to come
}

function readCode(params: { get: (key: string) => string | null }) {
  const code = params.get("code");
  return isCode(code) ? code : "";
}

const countPeople = (count: number) => (count === 1 ? "1 guest" : `${count} guests`);

const never = () => () => {};

// Today in the visitor's own time zone. The server can't know that, so it is ""
// until the page runs in the browser.
function useToday() {
  return useSyncExternalStore(never, () => toText(new Date()), () => "");
}
