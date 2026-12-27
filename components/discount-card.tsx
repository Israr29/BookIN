"use client";

import { useRef, useState, type PointerEvent } from "react";

import { Button } from "@/components/ui/button";
import type { Discount, Offer } from "@/lib/booking";
import { formatDay } from "@/lib/search";
import { useBooking, type Booking } from "@/lib/use-booking";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

const tearAt = 70; // how far, in pixels, the green part must be pulled before it tears off
const rest = "translate(0px, 0px) rotate(0deg)";

type CouponProps = {
  discount: Discount & { endsOn?: string | null };
  city: string;
  isUsed: boolean;
  onChange: (isUsed: boolean) => void;
};

// A paper coupon. Guests tear off the green part to use the discount.
export function Coupon({ discount, city, isUsed, onChange }: CouponProps) {
  const card = useRef<HTMLDivElement>(null);
  const isFocusLost = useRef(false);
  return (
    <div className="@container">
      <div ref={card} className="flex min-h-30 @sm:min-h-37">
        <div
          className={cn(
            "relative min-w-0 flex-1 rounded-l-2xl bg-[#fbf4e4] px-5 py-4 text-left outline-2 -outline-offset-2 outline-transparent transition-[outline-color,border-radius] delay-500 duration-500 motion-reduce:transition-none @sm:px-6.5 @sm:py-6",
            isUsed && "rounded-r-2xl outline-primary",
          )}
        >
          <p className="text-[2rem] leading-none font-bold tracking-[-0.04em] @sm:text-[2.875rem]">
            {discount.percent}% off
          </p>
          <p className="mt-2.5 truncate text-[0.9375rem] leading-snug @sm:text-[1.0625rem]">Your stay in {city}</p>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-[#6b6559] @sm:text-[0.9375rem]">
            Code {discount.code}
            {discount.endsOn && `, until ${formatDay(discount.endsOn)}`}
          </p>
          {isUsed && (
            <Button
              variant="ghost"
              ref={(button) => {
                if (isFocusLost.current) button?.focus({ preventScroll: true });
                isFocusLost.current = false;
              }}
              onClick={() => onChange(false)}
              className="absolute top-3 right-3 h-9 cursor-pointer rounded-lg px-2.5 text-sm hover:bg-black/5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-backwards motion-safe:delay-700"
            >
              Remove<span className="sr-only"> the discount</span>
            </Button>
          )}
        </div>
        <div
          className={cn(
            "flex w-[32%] shrink-0 transition-[width] delay-500 duration-500 motion-reduce:transition-none",
            isUsed && "w-0",
          )}
        >
          {!isUsed && (
            <Stub
              code={discount.code}
              onTear={() => {
                // The green part goes away, so whoever uses the keyboard goes on from "Remove".
                isFocusLost.current = document.activeElement?.matches(":focus-visible") ?? false;
                onChange(true);
                card.current?.animate([{ rotate: "0deg" }, { rotate: "-1.5deg" }, { rotate: "0deg" }], 500);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// The green part. Guests pull it off with the mouse or a finger, or just click it.
function Stub({ code, onTear }: { code: string; onTear: () => void }) {
  const stub = useRef<HTMLButtonElement>(null);
  const [isPulled, setIsPulled] = useState(false);
  // The green part that moves is a copy on top of the page. That way it can fall over everything
  // else, and never makes the page wider.
  const pull = useRef<{ copy: HTMLElement; startX: number; startY: number; at: string; far: boolean } | null>(null);

  const wasPull = useRef(false);
  const isTorn = useRef(false);

  function makeCopy() {
    const copy = stub.current!.cloneNode(true) as HTMLElement;
    const { left, top, width, height } = stub.current!.parentElement!.getBoundingClientRect();
    copy.setAttribute("aria-hidden", "true");
    copy.tabIndex = -1;
    copy.classList.add("coupon-copy");
    Object.assign(copy.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    document.body.append(copy);
    return copy;
  }

  function startPull(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || pull.current || isTorn.current) return;
    wasPull.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = { copy: makeCopy(), startX: event.clientX, startY: event.clientY, at: rest, far: false };
  }

  function movePull(event: PointerEvent<HTMLButtonElement>) {
    const now = pull.current;
    if (!now) return;
    const x = event.clientX - now.startX;
    const y = event.clientY - now.startY;
    if (!isPulled && Math.hypot(x, y) > 4) setIsPulled(true);
    now.far ||= Math.hypot(x, y) > tearAt;
    // Still attached at its lower corner it only bends. Then it comes loose and follows the hand.
    const bend = Math.min(Math.max(x, 0) / tearAt, 1);
    now.at = now.far ? `translate(${x}px, ${y}px) rotate(13deg)` : `translate(${bend * 10}px, 0px) rotate(${bend * 13}deg)`;
    now.copy.style.transform = now.at;
  }

  // A pull ends here. Without one, the click event that comes next does the tearing.
  function endPull(event: PointerEvent<HTMLButtonElement>) {
    const now = pull.current;
    if (!now) return;
    const distance = Math.hypot(event.clientX - now.startX, event.clientY - now.startY);
    wasPull.current = now.far || distance > 12;
    if (now.far && event.type !== "pointercancel") tear();
    else if (wasPull.current || event.type === "pointercancel") letGo();
  }

  function letGo() {
    const now = pull.current;
    pull.current = null;
    if (!now) return;
    now.copy.animate([{ transform: now.at }, { transform: rest }], { duration: 220, easing: "ease-out" }).onfinish = () => {
      now.copy.remove();
      setIsPulled(false);
    };
  }

  function tear() {
    const copy = pull.current?.copy ?? makeCopy();
    const from = pull.current?.at ?? rest;
    const isLoose = pull.current?.far ?? false;
    pull.current = null;
    isTorn.current = true;
    setIsPulled(true); // stays hidden until the page has the discount
    onTear();

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return copy.remove();
    const [x, y] = from.match(/-?[\d.]+/g)!.map(Number);
    const ripped = `translate(${x + (isLoose ? 0 : 60)}px, ${y}px) rotate(15deg)`;
    copy.animate(
      [
        { transform: from, opacity: 1, easing: "cubic-bezier(0.5, 0, 0.6, 1)" },
        ...(isLoose ? [] : [{ transform: "translate(6px, 0px) rotate(13deg)", opacity: 1, offset: 0.25 }]),
        { transform: ripped, opacity: 1, offset: isLoose ? 0.05 : 0.45, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
        { transform: `translate(${x + (isLoose ? 40 : 100)}px, ${y + 420}px) rotate(52deg)`, opacity: 0 },
      ],
      { duration: isLoose ? 800 : 1200 },
    ).onfinish = () => copy.remove();
  }

  return (
    <button
      ref={stub}
      type="button"
      onPointerDown={startPull}
      onPointerMove={movePull}
      onPointerUp={endPull}
      onPointerCancel={endPull}
      onClick={() => {
        if (!wasPull.current && !isTorn.current) tear();
        wasPull.current = false;
      }}
      className={cn("coupon-stub", isPulled && "opacity-0")}
    >
      <span>
        Tear
        <br /> to use
      </span>
      <span className="sr-only"> the discount {code}</span>
    </button>
  );
}

// For the home and hotel pages. The code goes into the page address, and from there to checkout.
export function DiscountCard({ offer, booking }: { offer: Offer; booking: Booking }) {
  return (
    <Coupon
      discount={offer}
      city={booking.listing.city}
      isUsed={booking.code === offer.code}
      onChange={(isUsed) => booking.change({ code: isUsed ? offer.code : "" })}
    />
  );
}

// On phones and tablets the booking card is behind a button, so the page shows the coupon too.
export function PageDiscountCard({ listing, offer }: { listing: Listing; offer: Offer }) {
  const booking = useBooking(listing);
  return (
    <div className="mx-auto max-w-[27.5rem]">
      <DiscountCard offer={offer} booking={booking} />
    </div>
  );
}
