"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

import { useAccountTools } from "@/components/account-provider";
import { RollingMoney } from "@/components/rolling-money";
import { Button, buttonVariants } from "@/components/ui/button";
import { getDiscount, type Discount } from "@/lib/booking";
import { getCheckoutUrl, money } from "@/lib/listings";
import { formatDay, getTripQuery } from "@/lib/search";
import type { Booking } from "@/lib/use-booking";
import { cn } from "@/lib/utils";

// The pieces that the booking card (computers) and the booking bar (phones) share.

type PriceProps = { booking: Booking; discount?: Discount | null };

export function PriceLine({ booking, discount }: PriceProps) {
  const { nights, price, dateProblem } = booking;
  const saved = discount ? getDiscount(price.stay, discount.percent) : 0;
  return nights && !dateProblem ? (
    <p>
      {discount && (
        <del className="mr-1.5 text-muted-foreground">
          <span className="sr-only">Before: </span>
          {money(price.total)}
        </del>
      )}
      <span className="text-[1.375rem] font-semibold">
        <RollingMoney amount={price.total - saved} />
      </span>{" "}
      for{" "}
      {nights === 1 ? "1 night" : `${nights} nights`}
    </p>
  ) : (
    <p>
      <span className="text-[1.375rem] font-semibold">{money(price.perNight)}</span> per night
    </p>
  );
}

// Says until when the chosen dates can be cancelled for free.
export function CancelNote({ booking }: { booking: Booking }) {
  const { trip, today, dateProblem, cancelDay } = booking;
  if (!trip.from || !today || dateProblem) return null;
  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-center text-sm">
      {cancelDay ? (
        <>
          Free cancellation until <span className="font-semibold">{formatDay(cancelDay)}</span>
        </>
      ) : (
        "Too close to check-in for free cancellation"
      )}
    </p>
  );
}

export function RoomSelect({ booking }: { booking: Booking }) {
  return (
    <label className="relative block px-3 py-2.5 focus-within:rounded-lg focus-within:ring-2 focus-within:ring-foreground">
      <span className="block text-[0.625rem] font-semibold uppercase">Room</span>
      <select
        value={booking.room?.id}
        onChange={(event) => booking.change({ room: event.target.value })}
        className="w-full cursor-pointer appearance-none truncate bg-transparent pr-8 text-sm outline-none"
      >
        {booking.rooms.map((room) => (
          <option key={room.id} value={room.id} disabled={room.roomsLeft === 0}>
            {room.name}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" aria-hidden />
    </label>
  );
}

export function ReserveButton({ booking, onNeedDates }: { booking: Booking; onNeedDates: () => void }) {
  const { listing, trip, room, code, nights, dateProblem, guestProblem } = booking;

  if (!nights || dateProblem) {
    return (
      <Button size="xl" onClick={onNeedDates} className="w-full cursor-pointer rounded-full">
        Check availability
      </Button>
    );
  }
  if (guestProblem) {
    return (
      <Button size="xl" disabled className="w-full rounded-full">
        Reserve
      </Button>
    );
  }
  const url = getCheckoutUrl(listing.id, getTripQuery(trip), room?.id);
  return <ReserveLink url={code ? `${url}&code=${code}` : url} />;
}

// Guests need an account to book. Visitors log in first and then go on to
// checkout. It is a real link, so it also works before the page is fully loaded:
// the checkout page asks for the login too.
function ReserveLink({ url }: { url: string }) {
  const { account, openLogin } = useAccountTools();
  const router = useRouter();

  async function reserve(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // opens a new tab
    event.preventDefault();
    const { user } = await account;
    if (user) router.push(url);
    else openLogin("email", url);
  }

  return (
    <Link href={url} onClick={reserve} className={cn(buttonVariants({ size: "xl" }), "w-full rounded-full")}>
      Reserve
    </Link>
  );
}

export function BookingProblem({ booking }: { booking: Booking }) {
  const problem = booking.dateProblem || booking.guestProblem;
  return problem ? (
    <p role="alert" className="text-sm font-medium text-destructive">
      {problem}
    </p>
  ) : null;
}

export function PriceDetails({ booking, discount }: PriceProps) {
  const { nights, price, dateProblem } = booking;
  if (!nights || dateProblem) return null;
  if (!discount) return <PriceTable price={price} nights={nights} />;
  const amount = getDiscount(price.stay, discount.percent);
  return (
    <PriceTable
      price={{ ...price, total: price.total - amount }}
      nights={nights}
      discount={{ code: discount.code, amount }}
    />
  );
}

type PriceTableProps = {
  price: Booking["price"]; // the total already has the discount in it
  nights: number;
  discount?: { code: string; amount: number };
};

export function PriceTable({ price, nights, discount }: PriceTableProps) {
  return (
    <dl className="space-y-3 text-[0.9375rem]">
      <div className="flex justify-between">
        <dt>
          {money(price.perNight)} x {nights === 1 ? "1 night" : `${nights} nights`}
        </dt>
        <dd>{money(price.stay)}</dd>
      </div>
      {price.cleaningFee > 0 && (
        <div className="flex justify-between">
          <dt>Cleaning fee</dt>
          <dd>{money(price.cleaningFee)}</dd>
        </div>
      )}
      {discount && (
        <div className="flex justify-between font-semibold text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-500">
          <dt>
            <span className="sr-only">Discount code </span>
            {discount.code}
          </dt>
          <dd>-{money(discount.amount)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t pt-4 font-semibold">
        <dt>Total</dt>
        <dd>
          {discount && (
            <del className="mr-2.5 font-normal text-muted-foreground">
              <span className="sr-only">Before: </span>
              {money(price.total + discount.amount)}
            </del>
          )}
          <RollingMoney amount={price.total} />
        </dd>
      </div>
    </dl>
  );
}
