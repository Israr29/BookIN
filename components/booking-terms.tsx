import { NewTab } from "@/components/new-tab";
import { daysToCancel, holdMinutes } from "@/lib/booking";
import { money } from "@/lib/listings";
import { formatDates, formatDay, formatGuests } from "@/lib/search";
import type { Booking } from "@/lib/use-booking";

// The rules of this booking, right above the "Pay" button.
export function BookingTerms({ booking, total }: { booking: Booking; total: number }) {
  const { trip, nights, cancelDay } = booking;
  return (
    <section aria-label="Before you pay" className="rounded-2xl border p-5 text-[0.9375rem]">
      <h3 className="font-semibold">Before you pay</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>
          You pay {money(total)} once for {nights === 1 ? "1 night" : `${nights} nights`}, {formatDates(trip)},{" "}
          {formatGuests(trip)}. All fees are in this price.
        </li>
        <li>
          {cancelDay
            ? `Cancel by ${formatDay(cancelDay)} and you get everything back. After that, there is no refund.`
            : `There is no refund, because check-in is less than ${daysToCancel} days away.`}
        </li>
        <li>You can&apos;t change the dates or guests after you pay.</li>
        <li>We hold the dates for {holdMinutes} minutes while you pay.</li>
      </ul>
      <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
        By pressing Pay you agree to the <NewTab href="/terms">Terms</NewTab> and the{" "}
        <NewTab href="/cancellation">Cancellation and refunds</NewTab> rules. The{" "}
        <NewTab href="/privacy">Privacy</NewTab> page says how we use your details.
      </p>
    </section>
  );
}
