import { Star } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { Stars } from "@/components/stars";
import { isGuestFavorite } from "@/lib/listings";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

// The rating under the title. Guest favorites get a box with laurels.
export function RatingBox({ listing }: { listing: Listing }) {
  const rating = listing.rating.toFixed(2);
  if (!isGuestFavorite(listing)) {
    return (
      <p className="mt-2 flex items-center justify-center gap-1.5 font-medium md:justify-start">
        <Star className="size-3.5 fill-current" aria-hidden />
        <span className="sr-only">Rated</span>
        {rating} <span aria-hidden>·</span>
        <a href="#reviews" className="underline underline-offset-2">
          {listing.reviewCount} reviews
        </a>
      </p>
    );
  }
  return (
    <div className="mt-6 flex items-center justify-center md:justify-between md:rounded-2xl md:border md:px-6 md:py-5">
      <div className="order-2 border-x px-5 md:order-1 md:border-0 md:p-0">
        <Laurels className="h-11">
          <span className="block w-18 text-center text-lg leading-[1.1] font-semibold">Guest favorite</span>
        </Laurels>
      </div>
      <p className="order-2 mx-5 hidden max-w-60 leading-snug font-medium md:block">
        Guests rate this {listing.type} 4.8 or higher out of 5
      </p>
      <div className="order-1 px-5 text-center md:order-3 md:pl-0">
        {/* The stars say the number to screen readers already. */}
        <p className="text-xl leading-tight font-semibold" aria-hidden>
          {rating}
        </p>
        <Stars rating={listing.rating} />
      </div>
      <a href="#reviews" className="order-4 px-5 text-center md:border-l md:pr-0">
        <span className="block text-xl leading-tight font-semibold">{listing.reviewCount}</span>
        <span className="block text-xs underline underline-offset-2">Reviews</span>
      </a>
    </div>
  );
}

// Something between two laurel branches.
export function Laurels({ children, className }: { children: ReactNode; className: string }) {
  const branch = (extra?: string) => (
    <Image src="/icons/laurel.webp" alt="" width={96} height={240} className={cn("w-auto", className, extra)} />
  );
  return (
    <div className="flex items-center justify-center gap-1">
      {branch()}
      {children}
      {branch("-scale-x-100")}
    </div>
  );
}
