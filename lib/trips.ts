import "server-only";

import { after } from "next/server";

import { holdMinutes } from "@/lib/booking";
import { getPayment, giveMoneyBack, isSafepayReady } from "@/lib/payments";
import { reportProblem } from "@/lib/problems";
import { isEmailReady, sendTripEmail } from "@/lib/send-receipt";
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
  paidAt: row.paid_at ?? null,
  booked: row.booked_place ?? null,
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

const pageSize = 100;
const longest = 240_000; // milliseconds. The daily check may take 5 minutes (app/api/daily)

// Finishes what is still open, for guests who paid and never came back to the website:
// - refunds that had to wait
// - payments of the last week that we don't know the end of
// - receipts and cancellations that were never emailed
// app/api/daily runs it once a day. The oldest ones go first, page after page, so none is
// ever left out because there are too many newer ones.
export async function checkOpenTrips() {
  const end = Date.now() + longest;
  const lastWeek = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const today = new Date().toISOString().slice(0, 10);
  const groups = [
    "and(status.eq.cancelled,safepay_charge.not.is.null,refunded_at.is.null)",
    `and(status.in.(pending,expired),created_at.gt.${lastWeek})`,
    `and(status.eq.confirmed,safepay_charge.not.is.null,receipt_sent_at.is.null,checkout_day.gte.${today}),` +
      `and(status.eq.cancelled,refunded_at.not.is.null,cancel_sent_at.is.null,checkout_day.gte.${today})`,
  ];
  const result = { checked: 0, changed: 0, failed: 0, isDone: true };
  await checkGroup(groups[0], end, result, finishTrip);
  await checkGroup(groups[1], end, result, finishTrip);
  if (isEmailReady) {
    await checkGroup(groups[2], end, result, async (trip) => {
      await sendTripEmail(trip);
      return trip;
    });
  }
  if (!result.isDone) reportProblem("The daily check ran out of time. The rest waits for tomorrow", { code: `${result.checked} checked` });
  return result;
}

type CheckResult = { checked: number; changed: number; failed: number; isDone: boolean };

async function checkGroup(group: string, end: number, result: CheckResult, finish: (trip: Trip) => Promise<Trip>) {
  let last: Trip | undefined;
  for (;;) {
    // Goes on after the last trip of the page before, not at a row number: trips that are
    // finished leave this list, and that would shift the others.
    let question = getAdmin().from("bookings").select("*").or(group);
    if (last) question = question.or(`created_at.gt."${last.createdAt}",and(created_at.eq."${last.createdAt}",id.gt.${last.id})`);
    const { data, error } = await question.order("created_at").order("id").limit(pageSize);
    check(error);
    const trips = (data ?? []).map(toTrip);
    // A few at a time, so Safepay doesn't get everything at once.
    for (let start = 0; start < trips.length; start += 5) {
      if (Date.now() > end) {
        result.isDone = false;
        return;
      }
      const batch = trips.slice(start, start + 5);
      const answers = await Promise.allSettled(batch.map(finish));
      answers.forEach((answer, index) => {
        result.checked += 1;
        if (answer.status === "rejected") {
          result.failed += 1;
          reportProblem("The daily check could not finish a booking", answer.reason);
        } else if (answer.value.status !== batch[index].status || answer.value.refundedAt !== batch[index].refundedAt) {
          result.changed += 1;
        }
      });
    }
    last = trips.at(-1);
    if (trips.length < pageSize) return;
  }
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
