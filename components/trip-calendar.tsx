"use client";

import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import { canPickDay } from "@/lib/booking";
import { formatDates, toDate, toText } from "@/lib/search";
import type { Booking } from "@/lib/use-booking";
import { cn } from "@/lib/utils";

type Props = {
  booking: Booking;
  heading: "h2" | "p";
  onDone?: () => void; // runs after both days are picked
  className?: string;
};

// Pick a check-in day, then a checkout day. Booked days are crossed out.
export function TripCalendar({ booking, heading: Heading, onDone, className }: Props) {
  const { listing, today, trip, nights, change } = booking;
  const [start, setStart] = useState(""); // set while only the check-in day is picked

  if (!today) return <div className="h-96 rounded-2xl bg-muted" />;

  function pick(date: Date) {
    const day = toText(date);
    if (start && day > start) {
      change({ from: start, to: day });
      setStart("");
      onDone?.();
    } else {
      setStart(day === start ? "" : day);
    }
  }

  const title = start
    ? "Select checkout date"
    : nights
      ? `${nights} ${nights === 1 ? "night" : "nights"} in ${listing.city}`
      : "Select check-in date";

  return (
    <div className={className}>
      <Heading className="text-[1.375rem] leading-tight font-semibold tracking-[-0.01em]">{title}</Heading>
      <p className="mt-1 text-sm text-muted-foreground">
        {start
          ? `Check-in on ${formatDates({ ...trip, from: start, to: "" })}`
          : formatDates(trip) || "Add your travel dates for the full price"}
      </p>
      <Calendar
        mode="range"
        numberOfMonths={2}
        showOutsideDays={false}
        startMonth={toDate(today)}
        defaultMonth={toDate(trip.from > today ? trip.from : today)}
        disabled={(date) => !canPickDay(listing, toText(date), start, today)}
        selected={start ? { from: toDate(start) } : { from: toDate(trip.from), to: toDate(trip.to) }}
        onSelect={(_, day) => pick(day)}
        classNames={{ disabled: "text-muted-foreground line-through opacity-50" }}
        // Phones have room for one month, so the second one is hidden there.
        className={cn(
          "mt-5 w-full p-0 [--cell-radius:1.5rem] [--cell-size:2rem] md:[&_.rdp-months]:gap-8 xl:[--cell-size:2.5rem]",
          "max-md:[&_.rdp-month:last-child]:hidden",
        )}
      />
      <div className="mt-3 flex h-8 justify-end">
        {(start || trip.from) && (
          <button
            type="button"
            onClick={() => {
              setStart("");
              change({ from: "", to: "" });
            }}
            className="cursor-pointer rounded-lg px-2 text-sm font-medium underline underline-offset-2 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Clear dates
          </button>
        )}
      </div>
    </div>
  );
}
