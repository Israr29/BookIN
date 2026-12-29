import { getCancelDay } from "@/lib/booking";
import { getListingUrl, getShortName, getStayTimes, money } from "@/lib/listings";
import { countNights, emptySearch, formatDay, formatGuests } from "@/lib/search";
import type { Listing, Trip, User } from "@/types";

// Collects everything a receipt says. The email and the PDF both use this, so
// they can never show different numbers.

const fullDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const formatFull = (day: string) => fullDate.format(new Date(day)); // "Mon, Dec 28, 2026"

export type Receipt = ReturnType<typeof getReceipt>;

export function getReceipt(trip: Trip, listing: Listing, guest: User, siteUrl: string) {
  const search = { ...emptySearch, ...trip };
  const nights = countNights(search);
  const times = getStayTimes(listing);
  const booked = getBookedPlace(trip, listing);
  const today = new Date().toISOString().slice(0, 10);
  const cancelDay = getCancelDay(trip.from, today);

  let cancelText = "Check-in is less than 5 days away, so this trip can't be refunded.";
  if (trip.refundedAt) cancelText = "This trip was cancelled and the whole test payment was sent back.";
  else if (trip.status === "cancelled") cancelText = "This trip was cancelled. The test payment is on its way back.";
  else if (trip.from < today) cancelText = "This trip has already started, so it can't be refunded.";
  else if (cancelDay) cancelText = `Cancel until ${formatDay(cancelDay)} and get all your money back.`;

  return {
    number: getBookingNumber(trip),
    guest,
    paidOn: formatFull(trip.paidAt ?? trip.createdAt), // older trips only know when they were made
    ...booked,
    checkIn: { day: formatFull(trip.from), time: `After ${times.checkIn}` },
    checkOut: { day: formatFull(trip.to), time: `Before ${times.checkOut}` },
    facts: [
      { label: "Booking number", value: getBookingNumber(trip) },
      { label: "Guests", value: formatGuests(search) },
      ...(booked.room ? [{ label: "Room", value: booked.room }] : []),
    ],
    lines: [
      {
        label: `${money(trip.pricePerNight)} x ${nights === 1 ? "1 night" : `${nights} nights`}`,
        amount: formatAmount(trip.pricePerNight * nights),
      },
      ...(trip.cleaningFee > 0 ? [{ label: "Cleaning fee", amount: formatAmount(trip.cleaningFee) }] : []),
      ...(trip.discount > 0
        ? [{ label: `Discount (${trip.discountCode})`, amount: `-${formatAmount(trip.discount)}` }]
        : []),
    ],
    total: formatAmount(trip.total),
    isCancelled: trip.status === "cancelled",
    isRefunded: trip.refundedAt !== null,
    cancelText,
    tripUrl: `${siteUrl}/trips/${trip.id}`,
    listingUrl: `${siteUrl}${getListingUrl(listing)}`,
  };
}

// The place as it was when the guest booked it. Trips from before supabase/bookings.sql saved
// this show the place as it is now.
export function getBookedPlace(trip: Trip, listing: Listing) {
  const now = {
    place: getShortName(listing),
    city: listing.city,
    country: listing.country,
    photo: listing.photos[0],
    room: listing.type === "hotel" ? listing.rooms.find((item) => item.id === trip.roomId)?.name : undefined,
  };
  const then = trip.booked;
  const { city, country, photo, place, room } = then
    ? {
        place: then.type === "home" ? `${then.propertyType} in ${then.city}` : then.title,
        city: then.city,
        country: then.country,
        photo: then.photo ?? now.photo,
        room: then.room ?? undefined,
      }
    : now;
  return { place, city, location: `${city}, ${country}`, photo, room };
}

export const getBookingNumber = (trip: Trip) => trip.id.slice(0, 8).toUpperCase();

// Receipts always show the cents: "$460.00".
const formatAmount = (dollars: number) =>
  dollars.toLocaleString("en-US", { style: "currency", currency: "USD" });
