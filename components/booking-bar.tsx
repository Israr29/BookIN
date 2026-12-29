"use client";

import { useState } from "react";

import { BookingProblem, CancelNote, PriceDetails, PriceLine, ReserveButton, RoomSelect } from "@/components/booking-parts";
import { DiscountCard } from "@/components/discount-card";
import { WhoPanel } from "@/components/search-panels";
import { TripCalendar } from "@/components/trip-calendar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Offer } from "@/lib/booking";
import { formatDates, formatGuests } from "@/lib/search";
import { useBooking } from "@/lib/use-booking";
import type { Listing } from "@/types";

// The bar at the bottom of phones and tablets. It opens the same choices as
// the booking card, on a full page.
export function BookingBar({ listing, offer }: { listing: Listing; offer: Offer | null }) {
  const booking = useBooking(listing);
  const { trip, rooms, maxPlaces, change } = booking;
  const discount = offer?.code === booking.code ? offer : null;
  const [isOpen, setIsOpen] = useState(false);
  const problem = booking.dateProblem || booking.guestProblem;

  return (
    <>
      <section
        aria-label="Your trip"
        className="sticky bottom-0 z-30 flex items-center justify-between gap-4 border-t bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6 lg:hidden"
      >
        <button type="button" onClick={() => setIsOpen(true)} className="min-w-0 cursor-pointer text-left text-sm">
          <PriceLine booking={booking} discount={discount} />
          <span className="block truncate underline underline-offset-2">
            {problem || [formatDates(trip) || "Add dates", formatGuests(trip)].join(" · ")}
          </span>
        </button>
        <div className="shrink-0">
          <ReserveButton booking={booking} onNeedDates={() => setIsOpen(true)} />
        </div>
      </section>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 text-base sm:max-w-none">
          <DialogTitle className="border-b px-5 py-5 text-base font-semibold">Your trip</DialogTitle>
          <div className="no-scrollbar mx-auto w-full max-w-2xl flex-1 space-y-6 overflow-y-auto px-5 py-6">
            <TripCalendar booking={booking} heading="p" />
            <div className="border-t pt-6">
              <p className="mb-2 text-[1.375rem] font-semibold">Guests</p>
              <WhoPanel search={trip} onChange={change} most={maxPlaces} fewestAdults={1} />
              <p className="px-2 pt-2 text-sm text-muted-foreground">
                Up to {maxPlaces} guests, not counting infants.
              </p>
            </div>
            {rooms.length > 0 && (
              <div className="rounded-lg border border-input">
                <RoomSelect booking={booking} />
              </div>
            )}
            <CancelNote booking={booking} />
            {offer && <DiscountCard offer={offer} booking={booking} />}
            <PriceDetails booking={booking} discount={discount} />
          </div>
          <div className="space-y-3 border-t px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <BookingProblem booking={booking} />
            <p className="text-center text-sm text-muted-foreground">Test booking, no real money is charged</p>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="h-12 w-full cursor-pointer rounded-full bg-primary font-medium text-primary-foreground"
            >
              Done
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
