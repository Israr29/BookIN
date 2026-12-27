import { getShortName } from "@/lib/listings";
import type { Listing } from "@/types";

// What the AI may know about a place. All of it is on the public page too.
export function toFacts(listing: Listing) {
  const { title, city, country, rating, reviewCount, description, amenities } = listing;
  const shared = { name: getShortName(listing), title, city, country, rating, reviewCount, description, amenities };
  if (listing.type === "hotel") {
    const rooms = listing.rooms.map(({ name, beds, guests, pricePerNight }) => ({ name, beds, guests, pricePerNight }));
    return { kind: "Hotel", ...shared, rooms };
  }
  const { propertyType, guests, bedrooms, beds, bathrooms, pricePerNight, cleaningFee } = listing;
  return { kind: propertyType, ...shared, guests, bedrooms, beds, bathrooms, pricePerNight, cleaningFee };
}
