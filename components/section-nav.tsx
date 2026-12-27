"use client";

import { Star } from "lucide-react";
import { Suspense, useEffect, useState } from "react";

import { PriceLine, ReserveButton } from "@/components/booking-parts";
import { useBooking } from "@/lib/use-booking";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

const links = [
  { label: "Photos", href: "#photos" },
  { label: "Amenities", href: "#amenities" },
  { label: "Reviews", href: "#reviews" },
  { label: "Location", href: "#location" },
];

const isAbove = (id: string, line: number) =>
  (document.getElementById(id)?.getBoundingClientRect().bottom ?? Infinity) < line;

// Takes the place of the header once the photos have scrolled away. The price
// joins it when the booking card is out of view too.
export function SectionNav({ listing }: { listing: Listing }) {
  const [photosGone, setPhotosGone] = useState(false);
  const [cardGone, setCardGone] = useState(false);

  useEffect(() => {
    const update = () => {
      setPhotosGone(isAbove("photos", 0));
      setCardGone(isAbove("booking", 300));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!photosGone) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-45 hidden border-b bg-background md:block">
      <div className="mx-auto flex h-24 max-w-[76rem] items-center justify-between px-6 lg:px-12">
        <nav aria-label="On this page" className="flex h-full gap-6 text-sm font-medium">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="flex items-center border-b-4 border-transparent pt-1 outline-none hover:border-foreground focus-visible:border-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className={cn("hidden", cardGone && "lg:block")}>
          <Suspense>
            <NavBooking listing={listing} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function NavBooking({ listing }: { listing: Listing }) {
  const booking = useBooking(listing);
  return (
    <div className="flex items-center gap-5">
      <div className="text-sm leading-tight [&_span]:text-base">
        <PriceLine booking={booking} />
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-2.5 fill-foreground stroke-foreground" aria-hidden />
          {listing.rating.toFixed(2)} · {listing.reviewCount} reviews
        </p>
      </div>
      <div className="w-44">
        <ReserveButton
          booking={booking}
          onNeedDates={() => document.getElementById("availability")?.scrollIntoView({ behavior: "smooth" })}
        />
      </div>
    </div>
  );
}
