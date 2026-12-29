import { ChevronLeft, Download } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PriceTable } from "@/components/booking-parts";
import { CancelTrip } from "@/components/cancel-trip";
import { LoginPrompt } from "@/components/login-prompt";
import { buttonVariants } from "@/components/ui/button";
import { getAccount } from "@/lib/account";
import { getCancelDay } from "@/lib/booking";
import { getCheckoutUrl, getListingUrl, getPhotoUrl, getStayTimes, money } from "@/lib/listings";
import { getPlacesById } from "@/lib/places";
import { getBookedPlace, getBookingNumber } from "@/lib/receipt";
import { countNights, emptySearch, formatDates, formatDay, formatGuests, getTripQuery } from "@/lib/search";
import { isEmailReady } from "@/lib/send-receipt";
import { getTrip } from "@/lib/trips";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your trip | BookIN", robots: { index: false } };

type Props = PageProps<"/trips/[id]">;

export default function TripPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-[68rem] px-5 pt-8 pb-16 md:px-6 lg:px-12">
      <Suspense fallback={<div role="status" aria-label="Loading trip" className="h-96 animate-pulse rounded-3xl bg-muted" />}>
        <TripDetails {...props} />
      </Suspense>
    </main>
  );
}

async function TripDetails({ params, searchParams }: Props) {
  const [{ id }, query, { user }] = await Promise.all([params, searchParams, getAccount()]);
  if (!user) return <LoginPrompt title="Trips" text="Log in to see your trips" />;

  // Asks Safepay about the payment first, so this is up to date.
  const trip = await getTrip(id);
  const listing = trip ? (await getPlacesById([trip.listingId]))[0] : undefined;
  if (!trip || !listing) notFound();

  const today = new Date().toISOString().slice(0, 10);
  const search = { ...emptySearch, ...trip };
  const nights = countNights(search);
  const booked = getBookedPlace(trip, listing);
  const cancelDay = getCancelDay(trip.from, today);
  const isPast = trip.to < today;

  // Safepay sent the guest back after paying, or didn't answer when we asked. We don't know
  // yet if they paid, so we never ask them to pay again here.
  const isChecking = trip.status !== "confirmed" && trip.status !== "cancelled" && (trip.isUnsure || (query.paid && trip.status === "pending"));

  let title = `Your trip to ${booked.city}`;
  let text = "";
  if (trip.status === "confirmed") {
    if (query.paid) {
      title = "Your practice trip is booked";
      text = `Thank you, your test payment went through. No real money moved, and nobody is expecting you in ${booked.city}.`;
      if (isEmailReady) text += ` We're sending your receipt to ${user.email}.`;
    }
  } else if (trip.status === "cancelled") {
    title = "This trip is cancelled";
    text = trip.refundedAt
      ? `The test payment of ${money(trip.total)} was sent back. No real money moved, so nothing shows up at your bank.`
      : `The test payment of ${money(trip.total)} is on its way back. This can take until tomorrow. Open this page again to check.`;
  } else if (isChecking) {
    title = "We're checking your payment";
    text = "We haven't heard from Safepay yet, so this trip isn't booked yet. Please don't pay again. Wait a minute, then check again.";
  } else {
    title = "You haven't paid yet";
    text =
      trip.status === "pending"
        ? "We only hold these dates for a short time, so finish the payment soon."
        : "The time to pay ran out, so nothing was booked or charged.";
  }

  const times = getStayTimes(listing);
  const facts = [
    { label: "Check-in", value: `${formatDay(trip.from)}, after ${times.checkIn}` },
    { label: "Checkout", value: `${formatDay(trip.to)}, before ${times.checkOut}` },
    { label: "Guests", value: formatGuests(search) },
    ...(booked.room ? [{ label: "Room", value: booked.room }] : []),
    { label: "Booking number", value: getBookingNumber(trip) },
  ];

  return (
    <>
      <Link href="/trips" className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
        <ChevronLeft className="size-4" aria-hidden /> Trips
      </Link>
      <p className="mt-4 w-fit rounded-full border border-[#e8c766] bg-[#fff4d6] px-3 py-1 text-[0.8125rem] font-semibold">
        Test booking
      </p>
      <h1 className="mt-3 text-[1.75rem] font-semibold tracking-tight md:text-[2rem]">{title}</h1>
      {text && <p className="mt-2 text-lg text-muted-foreground">{text}</p>}

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div>
          <Link
            href={getListingUrl(listing)}
            className="relative block aspect-[16/9] overflow-hidden rounded-3xl bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Image
              src={getPhotoUrl(booked.photo)}
              alt={booked.photo.alt}
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
            />
          </Link>
          <h2 className="mt-5 text-xl font-semibold">{booked.place}</h2>
          <p className="text-muted-foreground">
            {booked.location} · {formatDates(search)}
          </p>
          <dl className="mt-6 divide-y border-y">
            {facts.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-6 py-4">
                <dt className="font-medium">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border p-6">
            <h2 className="mb-4 text-lg font-semibold">{trip.charge ? "Receipt" : "Price details"}</h2>
            <PriceTable
              nights={nights}
              price={{
                perNight: trip.pricePerNight,
                stay: trip.pricePerNight * nights,
                cleaningFee: trip.cleaningFee,
                total: trip.total,
              }}
              discount={trip.discountCode ? { code: trip.discountCode, amount: trip.discount } : undefined}
            />
            {trip.charge && (
              <>
                <p className="mt-4 text-sm text-muted-foreground">
                  {trip.refundedAt ? "Paid by card and refunded" : "Paid by card"}. This was a test payment.
                </p>
                {/* A plain link, because Next.js can't show a PDF as a page. */}
                <a
                  href={`/trips/${trip.id}/receipt`}
                  download
                  className={cn(buttonVariants({ variant: "outline", size: "xl" }), "mt-5 w-full")}
                >
                  <Download aria-hidden /> Download receipt
                </a>
              </>
            )}
          </section>

          {trip.status === "confirmed" && !isPast && (
            <section>
              <h2 className="text-lg font-semibold">Cancellation</h2>
              <p className="mt-1 mb-4 text-muted-foreground">
                {cancelDay
                  ? `You can cancel until ${formatDay(cancelDay)} and get all your money back.`
                  : "Check-in is less than 5 days away, so this trip can't be refunded."}
              </p>
              {cancelDay && <CancelTrip tripId={trip.id} refund={money(trip.total)} />}
            </section>
          )}
          {isChecking && (
            // A plain link loads the page again, and that asks Safepay again.
            <a href={`/trips/${trip.id}?paid=1`} className={buttonVariants({ size: "xl" })}>
              Check again
            </a>
          )}
          {!isChecking && (trip.status === "pending" || trip.status === "expired") && (
            <Link
              href={getCheckoutUrl(listing.id, getTripQuery(search), trip.roomId)}
              className={buttonVariants({ size: "xl" })}
            >
              {trip.status === "pending" ? "Finish payment" : "Try again"}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
