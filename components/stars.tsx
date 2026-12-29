import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

// Draws whole stars. Screen readers hear the exact rating.
export function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5">
      <span className="sr-only">{rating} out of 5 stars</span>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn("size-2.5", star <= Math.round(rating) ? "fill-current" : "fill-border stroke-border")}
          aria-hidden
        />
      ))}
    </span>
  );
}
