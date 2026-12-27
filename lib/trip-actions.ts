"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { isCode, type Discount } from "@/lib/booking";
import { money } from "@/lib/listings";
import { openPayment } from "@/lib/payments";
import { datesTag, getPlacesById, isListingId } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { isAllowed } from "@/lib/rate-limit";
import { countGuests, readSearch } from "@/lib/search";
import { getSession } from "@/lib/session";
import { dropTrip, getAdmin, getTrip, getUnpaidTrips, isCheckoutReady } from "@/lib/trips";
import type { FormResult } from "@/types";

const fail = (error: string): FormResult => ({ ok: false, error });

// The codes come from supabase/bookings.sql.
const problems: Record<string, string> = {
  BK001: "We can't find this place anymore.",
  BK002: "These dates don't work. Please pick other ones.",
  BK003: "Someone just booked these dates. Please pick other ones.",
  BK004: "That's too many guests for this place.",
  BK006: "This code doesn't work. Check the letters and numbers.",
  BK007: "You already used this code for another trip.",
  BK008: "This code is used up.",
  BK009: "You already have 3 trips without a payment. Pay for one of them in Trips, or try again in 40 minutes.",
};

type CodeResult = { discount: Discount; error?: undefined } | { discount?: undefined; error: string };

// Looks up a discount code. This only shows the new price. The database checks the code
// again when the guest books.
export async function checkCode(listingId: string, typed: string): Promise<CodeResult> {
  const session = await getSession();
  if (!session) return { error: "Please log in first." };
  if (!isCheckoutReady) return { error: "Payments aren't set up yet." };
  // Few tries, so nobody can guess codes.
  if (!(await isAllowed({ name: "code", who: session.user.id, max: 10, minutes: 10 }))) {
    return { error: "Too many tries. Please wait a few minutes." };
  }
  const code = typeof typed === "string" ? typed.trim().toUpperCase() : "";
  if (!isListingId(listingId) || !isCode(code)) return { error: problems.BK006 };
  const { data, error } = await getAdmin().rpc("check_discount", {
    guest_id: session.user.id,
    wanted_code: code,
    retry_listing: listingId,
  });
  if (error) {
    if (!problems[error.code]) reportProblem("Could not check a discount code", error);
    return { error: problems[error.code] ?? "We couldn't check the code. Please try again." };
  }
  return { discount: { code: data.code, percent: data.percent } };
}

// Runs when a guest presses "Pay". The browser only says what they want. The database checks the
// dates and the code, and works out the price. "seenTotal" is the price on the guest's screen,
// so nobody pays another price than they saw.
export async function startCheckout(listingId: string, query: string, seenTotal: number, code?: string): Promise<FormResult> {
  const session = await getSession();
  if (!session) return fail("Please log in first.");
  if (!isCheckoutReady) return fail("Payments aren't set up yet.");
  if (!isListingId(listingId) || typeof query !== "string") return fail(problems.BK001);
  if (code && !isCode(code)) return fail(problems.BK006);
  if (!(await isAllowed({ name: "checkout", who: session.user.id, max: 15, minutes: 15 }))) {
    return fail("Too many tries. Please wait a few minutes.");
  }

  const params = new URLSearchParams(query);
  const wish = readSearch((name) => params.get(name));
  const [listing] = await getPlacesById([listingId]);
  if (!listing) return fail(problems.BK001);
  if (!wish.from) return fail("Please pick your dates first.");
  if (countGuests(wish) === 0) wish.adults = 1;

  let target = "";
  try {
    // Lets go of an earlier try, so guests don't block their own dates. If they
    // had already paid for it, we show them that trip.
    for (const trip of await getUnpaidTrips(listingId)) {
      if ((await dropTrip(trip)).status === "confirmed") target = `/trips/${trip.id}`;
    }

    if (!target) {
      const { data, error } = await getAdmin().rpc("create_booking", {
        guest_id: session.user.id,
        wanted_listing: listingId,
        wanted_room: listing.type === "hotel" ? params.get("room") : null,
        from_day: wish.from,
        to_day: wish.to,
        adult_count: wish.adults,
        child_count: wish.children,
        infant_count: wish.infants,
        ...(code && { wanted_code: code }),
      });
      updateTag(datesTag);
      if (error) {
        if (!problems[error.code]) reportProblem("Could not make a booking", error);
        return fail(problems[error.code] ?? "Something went wrong. Nothing was charged. Please try again.");
      }

      const trip = await getTrip(data.id);
      if (!trip) throw new Error("The new booking is missing.");
      if (trip.total !== seenTotal) {
        await dropTrip(trip); // frees the dates again
        refresh(); // shows the new price
        return fail(`The price is ${money(trip.total)} now. Nothing was charged. Please check it, then press Pay again.`);
      }
      try {
        const payment = await openPayment(trip);
        // Saved before the guest gets the link, so we always know what they paid for.
        const saved = await getAdmin().from("bookings").update({ safepay_tracker: payment.tracker }).eq("id", trip.id);
        if (saved.error) throw new Error("The payment page wasn't saved.");
        target = payment.url;
      } catch (error) {
        await dropTrip(trip); // frees the dates again
        throw error;
      }
    }
  } catch (error) {
    reportProblem("Could not open the payment page", error);
    return fail("We couldn't open the payment page. Nothing was charged. Please try again.");
  }
  redirect(target);
}

export async function cancelTrip(tripId: string): Promise<FormResult> {
  const session = await getSession();
  if (!session) return fail("Please log in again.");
  if (!isCheckoutReady) return fail("Payments aren't set up yet.");
  if (!(await isAllowed({ name: "cancel", who: session.user.id, max: 10, minutes: 10 }))) {
    return fail("Too many tries. Please wait a few minutes.");
  }
  const trip = await getTrip(String(tripId));
  if (!trip) return fail("We can't find this trip.");

  const { error } = await getAdmin().rpc("cancel_booking", { guest_id: session.user.id, unwanted_booking: trip.id });
  if (error?.code === "BK005") return fail("This trip can't be cancelled for free anymore.");
  if (error) {
    reportProblem("Could not cancel a booking", error);
    return fail("We couldn't cancel this trip. Please try again.");
  }
  updateTag(datesTag);
  // Loading a cancelled trip also gives the money back. If Safepay can't do it yet, the
  // trip page tries again on the next visit.
  await getTrip(trip.id).catch(() => null);
  refresh();
  return { ok: true };
}
