import "server-only";

import { after } from "next/server";

import { holdMinutes } from "@/lib/booking";
import { getPayment, giveMoneyBack, isSafepayReady } from "@/lib/payments";
import { reportProblem } from "@/lib/problems";
import { sendTripEmail } from "@/lib/send-receipt";
import { getSession } from "@/lib/session";
import { adminDatabase } from "@/lib/supabase";
import type { Trip } from "@/types";

// Loads bookings and keeps them in step with Safepay. The rules, such as "no
// double bookings", are in the database: supabase/bookings.sql.

export const isCheckoutReady = Boolean(isSafepayReady && adminDatabase);

// supabase/bookings.sql decides what is in a row. "never" fits every type below.
type Row = Record<string, never>;

// The database has other names for things than our own code.
const toTrip = (row: Row): Trip => ({
  id: row.id,
  userId: row.user_id,
  status: row.status,
  listingId: row.listing_id,
  roomId: row.room_id,
  from: row.first_night,
  to: row.checkout_day,
  adults: row.adults,
  children: row.children,
  infants: row.infants,
  pricePerNight: row.price_per_night,
  cleaningFee: row.cleaning_fee,
  // Missing until the newest supabase/bookings.sql has been run.
  discountCode: row.discount_code ?? null,
  discount: row.discount ?? 0,
  total: row.total,
  tracker: row.safepay_tracker,
  charge: row.safepay_charge,
  refundedAt: row.refunded_at,
  createdAt: row.created_at,
  receiptSentAt: row.receipt_sent_at,
  cancelSentAt: row.cancel_sent_at,
});

export function getAdmin() {
  if (!adminDatabase) throw new Error("SUPABASE_SECRET_KEY is missing in .env.local.");
  return adminDatabase;
}

const getAge = (trip: Trip) => (Date.now() - Date.parse(trip.createdAt)) / 60_000; // in minutes

const isTripId = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);

function check(error: { code: string } | null) {
  if (error) throw new Error(`Supabase couldn't load or save a booking (${error.code || "no answer"}).`);
}

// Database functions answer with the whole row, so we load our own version of it.
async function loadTrip(id: string) {
  const { data, error } = await getAdmin().from("bookings").select("*").eq("id", id).single();
  check(error);
  return toTrip(data);
}

// The trips of whoever is logged in, newest dates first. There is no filter on the person here,
// because the database only returns their own rows. It also looks at bookings
// that just expired, in case the guest paid at the very last moment.
export async function getTrips() {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await session.supabase
    .from("bookings")
    .select("*")
    .or(`status.neq.expired,created_at.gt.${new Date(Date.now() - 3 * 3_600_000).toISOString()}`)
    .order("first_night", { ascending: false })
    .limit(100);
  check(error);
  const trips = await updateTrips((data ?? []).map(toTrip));
  // A trip without a payment page can never be paid.
  return trips.filter((trip) => trip.status !== "expired" && (trip.status !== "pending" || trip.tracker));
}

export async function getTrip(id: string) {
  const session = await getSession();
  if (!session || !isTripId(id)) return null;
  const { data, error } = await session.supabase.from("bookings").select("*").eq("id", id).maybeSingle();
  check(error);
  return data ? (await updateTrips([toTrip(data)]))[0] : null;
}

// Unfinished bookings of this person for one place.
export async function getUnpaidTrips(listingId: string) {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await session.supabase
    .from("bookings")
    .select("*")
    .eq("listing_id", listingId)
    .eq("status", "pending");
  check(error);
  return (data ?? []).map(toTrip);
}

function updateTrips(trips: Trip[]) {
  return Promise.all(
    trips.map(async (trip) => {
      try {
        return await updateTrip(trip);
      } catch (error) {
        // Safepay is away or a refund has to wait. Show what we know, say that
        // we aren't sure, and try again next time.
        reportProblem("Could not update a booking", error);
        return { ...trip, isUnsure: true };
      }
    }),
  );
}

// Asks Safepay what happened to the payment and saves it. The trip page, the
// trips list and Safepay's own message (app/api/safepay) all use this. It can
// run many times without harm.
export async function updateTrip(trip: Trip): Promise<Trip> {
  if (!isCheckoutReady) return trip;
  let current = trip;

  if (["pending", "expired"].includes(trip.status) && trip.tracker) {
    const payment = await getPayment(trip);
    if (payment?.isPaid) {
      const { error } = await getAdmin().rpc("confirm_booking", { paid_booking: trip.id, charge_id: payment.charge });
      check(error);
      current = await loadTrip(trip.id);
    } else if (trip.status === "pending" && (!payment || payment.isClosed || getAge(trip) > holdMinutes)) {
      return releaseTrip(trip);
    }
  }

  try {
    // A cancelled trip that was paid still needs its money back. If that didn't
    // work when the guest cancelled, this finishes it later.
    if (current.status === "cancelled" && current.charge && !current.refundedAt) {
      await giveMoneyBack(current);
      const refundedAt = new Date().toISOString();
      check((await getAdmin().from("bookings").update({ refunded_at: refundedAt }).eq("id", current.id)).error);
      current = { ...current, refundedAt };
    }
  } finally {
    emailGuest(current); // also when the refund has to wait
  }
  return current;
}

// Sends the receipt or the cancellation, if the guest doesn't have it yet.
function emailGuest(trip: Trip) {
  const isSent = trip.status === "confirmed" ? trip.receiptSentAt : trip.cancelSentAt;
  const isOver = trip.to < new Date().toISOString().slice(0, 10);
  if (!trip.charge || isSent || isOver) return;
  // after() sends it once the page is on its way, so nobody waits for it. If it
  // fails, the next visit to the trip tries again.
  after(() => sendTripEmail(trip));
}

async function releaseTrip(trip: Trip): Promise<Trip> {
  check((await getAdmin().rpc("release_booking", { unpaid_booking: trip.id })).error);
  return { ...trip, status: "expired" };
}

// For a guest who comes back without paying. If they did pay after all, the
// trip becomes "confirmed" instead. Safepay can't close a payment page early,
// so someone could still pay in an old tab. updateTrip then books the dates
// again, or gives the money back when somebody else took them.
export async function dropTrip(trip: Trip): Promise<Trip> {
  if (trip.tracker && (await getPayment(trip))?.isPaid) return updateTrip(trip);
  return releaseTrip(trip);
}

// Looks at every payment of the last week that isn't finished, for guests who paid and
// never came back to the website. app/api/daily runs it once a day.
export async function checkOpenTrips() {
  const lastWeek = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data, error } = await getAdmin()
    .from("bookings")
    .select("*")
    .or(
      `and(status.in.(pending,expired),created_at.gt.${lastWeek}),` +
        "and(status.eq.cancelled,safepay_charge.not.is.null,refunded_at.is.null)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  check(error);
  const trips = (data ?? []).map(toTrip);
  let changed = 0;
  let failed = 0;
  // A few at a time, so Safepay doesn't get everything at once.
  for (let start = 0; start < trips.length; start += 5) {
    const batch = trips.slice(start, start + 5);
    const results = await Promise.allSettled(batch.map(finishTrip));
    results.forEach((result, index) => {
      if (result.status === "rejected") {
        failed += 1;
        reportProblem("The daily check could not finish a booking", result.reason);
      } else if (result.value.status !== batch[index].status || result.value.refundedAt !== batch[index].refundedAt) {
        changed += 1;
      }
    });
  }
  return { checked: trips.length, changed, failed };
}

function finishTrip(trip: Trip) {
  // Without a payment page nobody can have paid for it.
  if (!trip.tracker && trip.status === "pending" && getAge(trip) > holdMinutes) return releaseTrip(trip);
  return updateTrip(trip);
}

export async function findTripByTracker(tracker: string) {
  const { data, error } = await getAdmin().from("bookings").select("*").eq("safepay_tracker", tracker).maybeSingle();
  check(error);
  return data ? toTrip(data) : null;
}
