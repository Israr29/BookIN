"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { BookingProblem, CancelNote, PriceDetails, PriceLine, ReserveButton, RoomSelect } from "@/components/booking-parts";
import { DiscountCard } from "@/components/discount-card";
import { WhoPanel } from "@/components/search-panels";
import { TripCalendar } from "@/components/trip-calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Offer } from "@/lib/booking";
import { formatDates, formatGuests } from "@/lib/search";
import { useBooking } from "@/lib/use-booking";
import type { Listing } from "@/types";

const fieldClass =
  "cursor-pointer px-3 py-2.5 text-left outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-foreground";
const labelClass = "block text-[0.625rem] font-semibold uppercase";

// The box on the right that stays in view while you scroll.
export function BookingCard({ listing, offer }: { listing: Listing; offer: Offer | null }) {
  const booking = useBooking(listing);
  const { trip, nights, rooms, maxPlaces, dateProblem, change } = booking;
  const discount = offer?.code === booking.code ? offer : null;
  const [datesOpen, setDatesOpen] = useState(false);

  const day = (date: string) => (date ? formatDates({ ...trip, from: date, to: "" }) : "Add date");

  return (
    <div className="sticky top-28 space-y-5">
      {nights > 0 && !dateProblem && (
        <p className="flex items-center justify-center gap-3 rounded-2xl border py-3 text-[0.9375rem] font-medium shadow-[0_6px_20px_rgba(0,0,0,0.12)]">
          <Image src="/icons/price-tag.webp" alt="" width={64} height={64} className="size-7" />
          Prices include all fees
        </p>
      )}
      <section
        aria-label="Your trip"
        className="rounded-2xl border p-6 shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
      >
      <PriceLine booking={booking} discount={discount} />

      <div className="mt-5 divide-y divide-input rounded-lg border border-input">
        <Popover open={datesOpen} onOpenChange={setDatesOpen}>
          <PopoverTrigger className={`${fieldClass} grid w-full grid-cols-2`}>
            <span>
              <span className={labelClass}>Check-in</span>
              <span className="text-sm">{day(trip.from)}</span>
            </span>
            <span className="-my-2.5 border-l border-input py-2.5 pl-3">
              <span className={labelClass}>Checkout</span>
              <span className="text-sm">{day(trip.to)}</span>
            </span>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            aria-label="Choose dates"
            className="w-[40rem] rounded-2xl p-6 shadow-[0_8px_28px_rgba(0,0,0,0.2)]"
          >
            <TripCalendar booking={booking} heading="p" onDone={() => setDatesOpen(false)} />
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger className={`${fieldClass} group flex w-full items-center justify-between`}>
            <span>
              <span className={labelClass}>Guests</span>
              <span className="text-sm">{formatGuests(trip)}</span>
            </span>
            <ChevronDown className="size-4 transition-transform group-data-popup-open:rotate-180" aria-hidden />
          </PopoverTrigger>
          <PopoverContent
            sideOffset={8}
            aria-label="Choose guests"
            className="w-(--anchor-width) rounded-2xl p-3 text-base shadow-[0_8px_28px_rgba(0,0,0,0.2)]"
          >
            <WhoPanel search={trip} onChange={change} most={maxPlaces} fewestAdults={1} />
            <p className="px-2 pt-2 pb-1 text-xs text-muted-foreground">
              Up to {maxPlaces} guests, not counting infants.
            </p>
          </PopoverContent>
        </Popover>

        {rooms.length > 0 && <RoomSelect booking={booking} />}
      </div>

      <div className="mt-4 space-y-4">
        <BookingProblem booking={booking} />
        <CancelNote booking={booking} />
        {offer && <DiscountCard offer={offer} booking={booking} />}
        <ReserveButton booking={booking} onNeedDates={() => setDatesOpen(true)} />
        {nights > 0 && <p className="text-center text-sm">Test booking, no real money is charged</p>}
        <PriceDetails booking={booking} discount={discount} />
      </div>
      </section>
    </div>
  );
}
