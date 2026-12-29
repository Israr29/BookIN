"use client";

import { ChevronLeft, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { BookingProblem, PriceDetails } from "@/components/booking-parts";
import { BookingTerms } from "@/components/booking-terms";
import { CheckoutCoupon } from "@/components/discount-code";
import { LoginButton } from "@/components/login-button";
import { PayForm } from "@/components/pay-form";
import { WhoPanel } from "@/components/search-panels";
import { TripCalendar } from "@/components/trip-calendar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getDiscount, type Discount, type Offer } from "@/lib/booking";
import { getListingUrl, getPhotoUrl, isGuestFavorite, money } from "@/lib/listings";
import { formatDates, formatDay, formatGuests, getTripQuery } from "@/lib/search";
import { useBooking, type Booking } from "@/lib/use-booking";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

type Props = { listing: Listing; offer: Offer | null; isLoggedIn: boolean; isReady: boolean };

// The "Confirm and pay" page. The dates, guests and room stay in the page
// address, so changing them here works the same as on the home or hotel page.
export function Checkout({ listing, offer, isLoggedIn, isReady }: Props) {
  const booking = useBooking(listing);
  const { trip, nights, room, dateProblem, guestProblem } = booking;
  const query = `${getTripQuery(trip)}${room ? `&room=${room.id}` : ""}`;
  const canPay = nights > 0 && !dateProblem && !guestProblem;
  // The code is in the address. Its discount only counts after our server has checked it.
  const [checked, setChecked] = useState<Discount | null>(null);
  const discount = checked?.code === booking.code ? checked : null;
  const saved = discount ? getDiscount(booking.price.stay, discount.percent) : 0;
  const codeQuery = booking.code ? `&code=${booking.code}` : "";

  return (
    <div className="md:px-14 lg:px-6">
      <div className="flex items-center gap-3 md:-ml-14">
        <Link
          href={`${getListingUrl(listing)}?${query}${codeQuery}`}
          aria-label="Back to the place"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary outline-none hover:bg-border focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="text-[1.75rem] font-semibold tracking-tight md:text-[2rem]">Confirm and pay</h1>
      </div>

      <LeftPayment />

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-20">
        <TripSummary booking={booking} discount={canPay ? discount : null} />

        <section>
          <h2 className="text-xl font-semibold">{isLoggedIn ? "Payment" : "Log in to book"}</h2>
          <p className="mt-2 mb-6 leading-relaxed">
            {isLoggedIn
              ? "You pay by card on a secure page from Safepay. BookIN never sees your card number."
              : "We save the trip in your account, so you can find it later."}
          </p>
          {!isLoggedIn ? (
            <LoginButton next={`/book/${listing.id}?${query}${codeQuery}`} />
          ) : !isReady ? (
            <p className="rounded-xl bg-muted p-4">Payments aren&apos;t set up yet, so you can&apos;t book.</p>
          ) : canPay ? (
            <div className="max-w-[27.5rem] space-y-6">
              <CheckoutCoupon booking={booking} offer={offer} discount={discount} onChecked={setChecked} />
              <BookingTerms booking={booking} total={booking.price.total - saved} />
              <PayForm
                listingId={listing.id}
                query={query}
                total={booking.price.total - saved}
                code={booking.code}
                isWaiting={booking.code !== "" && !discount}
                onProblem={() => setChecked(null)} // checks the code again, in case it changed
              />
            </div>
          ) : (
            <p className="rounded-xl bg-muted p-4">
              {dateProblem || guestProblem || "Add your dates to continue."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

// Says what happened when a guest comes back from Safepay without paying. The address gets
// "left" from app/book/back/[trip]/route.ts, after that asked Safepay. It goes away when the
// guest changes something.
function LeftPayment() {
  const left = useSearchParams().get("left");
  if (left !== "yes" && left !== "unsure") return null;
  return (
    <div role="status" className="mt-6 rounded-2xl border bg-muted p-5">
      <p className="font-semibold">{left === "yes" ? "You left the payment page" : "We couldn't check your payment"}</p>
      <p className="mt-1 text-[0.9375rem]">
        {left === "yes" ? (
          "Nothing was paid and nothing is booked. We let go of the dates, so someone else can take them. You can pay again below."
        ) : (
          <>
            Safepay didn&apos;t answer, so we don&apos;t know yet if you paid. Please look in{" "}
            <Link href="/trips" className="font-medium underline underline-offset-2">
              Trips
            </Link>{" "}
            before you pay again.
          </>
        )}
      </p>
    </div>
  );
}

type TripSummaryProps = { booking: Booking; discount: Discount | null };

function TripSummary({ booking, discount }: TripSummaryProps) {
  const { listing, today, trip, nights, rooms, room, maxPlaces, dateProblem, cancelDay, change } = booking;
  const [datesOpen, setDatesOpen] = useState(false);
  const places = room?.guests ?? maxPlaces; // the chosen room decides how many fit

  return (
    <aside aria-label="Your trip" className="rounded-3xl border p-6 lg:order-2">
      <div className="flex gap-4">
        <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
          <Image src={getPhotoUrl(listing.photos[0])} alt="" fill sizes="96px" className="object-cover" />
        </span>
        <div className="min-w-0 self-center">
          <p className="text-lg leading-snug font-semibold">{listing.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
            <span className="flex items-center gap-1">
              <Star className="size-3 fill-current" aria-hidden />
              {listing.rating.toFixed(2)} ({listing.reviewCount})
            </span>
            {isGuestFavorite(listing) && <span>Guest favorite</span>}
          </p>
        </div>
      </div>

      {nights > 0 && today && !dateProblem && (
        <div className="mt-5">
          <h2 className="font-semibold">{cancelDay ? "Free cancellation" : "No refund"}</h2>
          <p className="text-[0.9375rem]">
            {cancelDay
              ? `Cancel by ${formatDay(cancelDay)} for a full refund. After that, there is no refund.`
              : "Check-in is less than 5 days away, so this trip can't be refunded."}
          </p>
        </div>
      )}

      <div className="mt-5 divide-y border-y">
        <Row label="Dates" value={formatDates(trip) || "Add your dates"}>
          <Dialog open={datesOpen} onOpenChange={setDatesOpen}>
            <ChangeButton label="dates" />
            <ChangeWindow title="Change dates" wide>
              <TripCalendar booking={booking} heading="p" onDone={() => setDatesOpen(false)} />
            </ChangeWindow>
          </Dialog>
        </Row>
        <Row label="Guests" value={formatGuests(trip)}>
          <Dialog>
            <ChangeButton label="guests" />
            <ChangeWindow title="Change guests">
              <WhoPanel search={trip} onChange={change} most={places} fewestAdults={1} />
              <p className="px-2 pt-4 text-sm text-muted-foreground">
                This {room ? "room" : "home"} fits up to {places === 1 ? "1 guest" : `${places} guests`}, not counting
                infants.
              </p>
            </ChangeWindow>
          </Dialog>
        </Row>
        {room && (
          <Row label="Room" value={room.name}>
            <Dialog>
              <ChangeButton label="room" />
              <ChangeWindow title="Change room">
                <RoomChoice rooms={rooms} chosen={room.id} onChoose={(id) => change({ room: id })} />
              </ChangeWindow>
            </Dialog>
          </Row>
        )}
      </div>

      <div className="mt-5 space-y-3">
        <BookingProblem booking={booking} />
        {nights > 0 && !dateProblem && <h2 className="font-semibold">Price details</h2>}
        <PriceDetails booking={booking} discount={discount} />
      </div>
    </aside>
  );
}

function Row({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-5">
      <div>
        <p className="font-semibold">{label}</p>
        <p className="mt-0.5 text-[0.9375rem]">{value}</p>
      </div>
      {children}
    </div>
  );
}

function ChangeButton({ label }: { label: string }) {
  return (
    <DialogTrigger render={<Button variant="secondary" size="lg" className="cursor-pointer px-4" />}>
      Change<span className="sr-only"> {label}</span>
    </DialogTrigger>
  );
}

function ChangeWindow({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <DialogContent
      overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-none"
      className={cn(
        "no-scrollbar max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto rounded-4xl p-6 text-base sm:p-8",
        wide ? "sm:max-w-[44rem]" : "sm:max-w-md",
      )}
    >
      <DialogTitle className="text-center text-lg font-semibold">{title}</DialogTitle>
      <div>{children}</div>
    </DialogContent>
  );
}

type RoomChoiceProps = { rooms: Booking["rooms"]; chosen: string; onChoose: (id: string) => void };

function RoomChoice({ rooms, chosen, onChoose }: RoomChoiceProps) {
  return (
    <div role="radiogroup" aria-label="Room" className="space-y-3">
      {rooms.map((room) => (
        <label
          key={room.id}
          className={cn(
            "flex items-center gap-4 rounded-xl border p-4 has-checked:border-foreground has-checked:ring-1 has-checked:ring-foreground",
            room.roomsLeft > 0 ? "cursor-pointer" : "opacity-50",
          )}
        >
          <input
            type="radio"
            name="room"
            checked={room.id === chosen}
            disabled={room.roomsLeft === 0}
            onChange={() => onChoose(room.id)}
            className="size-4 accent-primary"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{room.name}</span>
            <span className="block text-sm text-muted-foreground">
              {room.roomsLeft === 0
                ? "Not free on these dates"
                : `Up to ${room.guests === 1 ? "1 guest" : `${room.guests} guests`}`}
            </span>
          </span>
          <span className="text-sm">{money(room.pricePerNight)} a night</span>
        </label>
      ))}
    </div>
  );
}
