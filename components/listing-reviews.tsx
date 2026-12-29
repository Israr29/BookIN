import { CircleCheck, KeyRound, Map, MessageSquare, SprayCan, Star, Tag } from "lucide-react";

import { Avatar } from "@/components/avatar";
import { Laurels } from "@/components/rating-box";
import { Stars } from "@/components/stars";
import { isGuestFavorite } from "@/lib/listings";
import { getReviews } from "@/lib/places";
import type { Listing, Scores } from "@/types";

const monthAndYear = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export async function ListingReviews({ listing }: { listing: Listing }) {
  const reviews = await getReviews(listing.id, 10);
  const rating = listing.rating.toFixed(2);

  return (
    <>
      {isGuestFavorite(listing) ? (
        <div className="text-center">
          <h2>
            <span className="sr-only">Reviews, rated </span>
            <Laurels className="h-24 md:h-28">
              <span className="text-[4rem] leading-none font-bold tracking-[-0.04em] md:text-[5.5rem]">{rating}</span>
            </Laurels>
          </h2>
          <p className="mt-3 text-[1.375rem] font-semibold">Guest favorite</p>
          <p className="mx-auto mt-1 max-w-sm text-balance text-muted-foreground">
            Guests rate this {listing.type} 4.8 or higher, across {listing.reviewCount} reviews
          </p>
        </div>
      ) : (
        <h2 className="flex items-center gap-2 text-[1.375rem] font-semibold tracking-[-0.01em]">
          <Star className="size-5 fill-current" aria-hidden />
          {rating} <span aria-hidden>·</span> {listing.reviewCount} reviews
        </h2>
      )}

      <ScoreRow score={listing.scores} />

      <ul className="grid gap-x-16 gap-y-9 pt-9 md:grid-cols-2">
        {reviews.map((review) => (
          <li key={review.id}>
            <div className="flex items-center gap-3">
              <Avatar name={review.author} className="size-12 text-lg" />
              <div>
                <h3 className="font-medium">{review.author}</h3>
                <p className="text-sm text-muted-foreground">{monthAndYear.format(new Date(review.date))}</p>
              </div>
            </div>
            <p className="mt-3">
              <Stars rating={review.rating} />
            </p>
            <p className="mt-1.5 leading-relaxed">{review.text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-muted-foreground">
        These {reviews.length} reviews are examples written for this project. The number of reviews and the rating are made up too.
      </p>
    </>
  );
}

function ScoreRow({ score }: { score: Scores }) {
  const parts = [
    { label: "Cleanliness", value: score.cleanliness, icon: SprayCan },
    { label: "Accuracy", value: score.accuracy, icon: CircleCheck },
    { label: "Check-in", value: score.checkIn, icon: KeyRound },
    { label: "Communication", value: score.communication, icon: MessageSquare },
    { label: "Location", value: score.location, icon: Map },
    { label: "Value", value: score.value, icon: Tag },
  ];
  const cell = "min-w-32 shrink-0 px-5 first:pl-0 lg:min-w-0 lg:flex-1 lg:shrink";

  // Swipes sideways when the screen is too narrow for all seven.
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label="Scores"
      className="no-scrollbar mt-9 flex divide-x overflow-x-auto border-b pb-9 text-sm max-md:-mx-5 max-md:px-5"
    >
      <div className={`${cell} lg:flex-[1.4]`}>
        <p className="font-medium">Overall rating</p>
        <ul className="mt-1.5">
          {score.stars.map((percent, index) => (
            <li key={index} className="flex items-center gap-2 text-xs leading-3.5">
              <span className="sr-only">
                {5 - index} stars: {percent}% of reviews
              </span>
              <span aria-hidden>{5 - index}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-border">
                <span className="block h-full rounded-full bg-foreground" style={{ width: `${percent}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      {parts.map(({ label, value, icon: Icon }) => (
        <div key={label} className={`${cell} flex flex-col`}>
          <p className="font-medium">{label}</p>
          <p className="text-lg leading-snug font-semibold">{value.toFixed(1)}</p>
          <Icon className="mt-auto size-7" strokeWidth={1.4} aria-hidden />
        </div>
      ))}
    </div>
  );
}
