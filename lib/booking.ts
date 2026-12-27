import type { Hotel, Listing, Room } from "@/types";

// Date and price rules for one home or hotel. Dates are text like "2027-01-10",
// which sorts in the right order, so < and > work on them.

function getBooked(listing: Listing) {
  // Hotels count free rooms instead of booked days.
  return listing.type === "home" ? listing.booked : [];
}

// Two stays clash when each one starts before the other ends.
export function isFree(listing: Listing, from: string, to: string) {
  return !getBooked(listing).some((stay) => from < stay.to && stay.from < to);
}

// Can the visitor click this day in the calendar? "start" is the check-in day
// they already picked, or "" when they haven't.
export function canPickDay(listing: Listing, day: string, start: string, today: string) {
  if (day < today) return false;
  // A checkout day is fine as long as no booked night lies in between.
  if (start && day > start) return isFree(listing, start, day);
  return !getBooked(listing).some((stay) => stay.from <= day && day < stay.to);
}

// How many rooms of one kind are free on every night of a stay. Without dates
// it is how many the hotel has.
export function countFreeRooms(hotel: Hotel, room: Room, from: string, to: string) {
  const stays = hotel.booked.filter((stay) => stay.roomId === room.id && from < stay.to && stay.from < to);
  // The busiest night is always one on which a stay starts, or the first night.
  const nights = [from, ...stays.map((stay) => stay.from).filter((day) => day > from)];
  const taken = nights.map((night) => stays.filter((stay) => stay.from <= night && night < stay.to).length);
  return Math.max(room.roomsLeft - Math.max(...taken), 0);
}

// The cheapest free room that is big enough.
export function findRoom(hotel: Hotel, guests: number, from = "", to = ""): Room | undefined {
  return hotel.rooms
    .filter((room) => room.guests >= guests && countFreeRooms(hotel, room, from, to) > 0)
    .sort((a, b) => a.pricePerNight - b.pricePerNight)[0];
}

export const daysToCancel = 5;

const mostNights = 90;
// Two years, less two days because it can be another day in other time zones. Keep both limits
// inside the ones in supabase/bookings.sql.
const mostDaysAhead = 728;

const countDays = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

// Why nobody can book these dates, or "" when they are fine.
export function getDateProblem(from: string, to: string, today: string) {
  if (!from) return "";
  if (from < today) return "These dates have passed. Pick new ones.";
  if (countDays(from, to) > mostNights) return `A stay can be up to ${mostNights} nights. Pick fewer.`;
  if (countDays(today, from) > mostDaysAhead) return "You can book up to 2 years ahead. Pick earlier dates.";
  return "";
}

// How long the database holds the dates while a guest pays. Keep it the same as in
// supabase/bookings.sql.
export const holdMinutes = 40;

// The last day someone can cancel for free: 5 days before check-in. It is ""
// when that day has already passed, or when no dates are picked.
export function getCancelDay(from: string, today: string) {
  if (!from) return "";
  const day = new Date(`${from}T00:00Z`);
  day.setUTCDate(day.getUTCDate() - daysToCancel);
  const text = day.toISOString().slice(0, 10);
  return text >= today ? text : "";
}

// What a discount code takes off: a part of the price of the nights, in whole dollars. The
// database works it out in the same way when someone books (supabase/bookings.sql).
export function getDiscount(stay: number, percent: number) {
  return Math.floor((stay * percent + 50) / 100);
}

export type Discount = { code: string; percent: number };
export type Offer = Discount & { endsOn: string | null }; // a discount that everyone may see

// Discount codes are 3 to 12 capital letters and numbers.
export const isCode = (code: unknown): code is string => typeof code === "string" && /^[A-Z0-9]{3,12}$/.test(code);

export function getPrice(listing: Listing, nights: number, room?: Room) {
  const perNight =
    listing.type === "home" ? listing.pricePerNight : (room ?? listing.rooms[0]).pricePerNight;
  const cleaningFee = listing.type === "home" ? listing.cleaningFee : 0;
  const stay = perNight * nights;
  return { perNight, stay, cleaningFee, total: stay + cleaningFee };
}
