import { findRoom, getPrice } from "@/lib/booking";
import type { Home, Hotel, Listing, Photo } from "@/types";

// Small helpers for one home or hotel. lib/places.ts loads them.

export function getListingUrl(listing: Pick<Listing, "type" | "id">) {
  return listing.type === "home" ? `/homes/${listing.id}` : `/hotels/${listing.id}`;
}

// "Cabin in Field" for homes, the hotel's own name for hotels.
export function getShortName(listing: Listing | PinPlace) {
  return listing.type === "home"
    ? `${listing.propertyType} in ${listing.city}`
    : listing.title;
}

export function getStayTimes(listing: Listing) {
  return listing.type === "home"
    ? { checkIn: "3:00 PM", checkOut: "11:00 AM" }
    : { checkIn: "2:00 PM", checkOut: "12:00 PM" };
}

export const money = (amount: number) => `$${amount.toLocaleString("en-US")}`;

// "query" holds the dates and guests, such as "from=2027-01-10&to=2027-01-12&adults=2".
export function getCheckoutUrl(listingId: string, query: string, roomId?: string | null) {
  return `/book/${listingId}?${query}${roomId ? `&room=${roomId}` : ""}`;
}

export function isGuestFavorite(listing: Listing) {
  return listing.rating >= 4.8;
}

// The full price of a stay, with every fee included.
// Hotels have several rooms, so we use the cheapest one that is big enough.
export function getStayPrice(listing: Listing, nights: number, guests = 1, from = "", to = "") {
  const room = listing.type === "hotel" ? findRoom(listing, guests, from, to) : undefined;
  return getPrice(listing, nights, room).total;
}

// What one night costs, with the cheapest room for a hotel.
export function getNightPrice(listing: Listing | PinPlace, guests = 1, from = "", to = "") {
  const room = listing.type === "hotel" ? findRoom(listing as Hotel, guests, from, to) : undefined;
  return getPrice(listing as Listing, 1, room).perNight;
}

// "shape" is width:height, such as "7:10". Unsplash then cuts off what the page would hide
// anyway, so there is less to download.
export function getPhotoUrl(photo: Photo, shape?: string) {
  return `https://images.unsplash.com/${photo.id}?fm=webp&fit=crop${shape ? `&ar=${shape}` : ""}&w=1600&q=75`;
}

export type Destination = { city: string; country: string; summary: string };

// The part of a home or hotel that lib/places.ts loads for the map.
type PinFields = "id" | "title" | "city" | "country" | "latitude" | "longitude" | "rating" | "booked";
export type PinPlace = { photo: Photo } & (
  | Pick<Home, "type" | "propertyType" | "pricePerNight" | "cleaningFee" | PinFields>
  | (Pick<Hotel, "type" | PinFields> & { rooms: Omit<Hotel["rooms"][number], "name" | "beds">[] })
);

// One price tag on the map, ready for the browser.
export type Pin = {
  id: string;
  href: string;
  name: string;
  place: string; // "Naran, Pakistan"
  photoUrl: string;
  photoAlt: string;
  rating: number;
  price: number; // one night
  latitude: number;
  longitude: number;
};
