"use client";

import { Heart } from "lucide-react";
import { Suspense, useOptimistic, useState, useTransition } from "react";

import { useAccount, useAccountTools, type SavingListing } from "@/components/account-provider";
import { cn } from "@/lib/utils";
import { removeListing } from "@/lib/wishlist-actions";

type Props = {
  listing: SavingListing;
  name: string;
  // "photo" is a heart on top of a photo, "text" a button that says Save.
  look?: "photo" | "text";
};

const placeClasses = {
  photo: "absolute top-1.5 right-1.5 z-10 flex size-10 items-center justify-center rounded-full",
  text: "flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium underline underline-offset-2",
};

export function FavoriteButton(props: Props) {
  // Shows an empty heart for the moment before we know who is visiting.
  return (
    <Suspense
      fallback={
        <span className={placeClasses[props.look ?? "photo"]}>
          <HeartLabel isSaved={false} look={props.look} />
        </span>
      }
    >
      <HeartButton {...props} />
    </Suspense>
  );
}

function HeartButton({ listing, name, look = "photo" }: Props) {
  const { user, wishlists } = useAccount();
  const { startSaving, showNote } = useAccountTools();
  const [isRemoving, startRemoving] = useTransition();
  // Empties the heart right away, and fills it again if removing fails.
  const [isSaved, setIsSaved] = useOptimistic(
    wishlists.some((wishlist) => wishlist.listingIds.includes(listing.id)),
  );

  // The heart jumps when someone saves a place, but not when the page opens.
  const [wasSaved, setWasSaved] = useState(isSaved);
  const [isNew, setIsNew] = useState(false);
  if (wasSaved !== isSaved) {
    setWasSaved(isSaved);
    setIsNew(isSaved);
  }

  function click() {
    if (!isSaved) return startSaving(listing, user !== null);
    startRemoving(async () => {
      setIsSaved(false);
      const result = await removeListing(listing.id);
      showNote(result.ok ? "Removed from your wishlist" : result.error);
    });
  }

  return (
    <button
      type="button"
      onClick={click}
      disabled={isRemoving}
      aria-pressed={isSaved}
      aria-label={`Save ${name}`}
      className={cn(
        placeClasses[look],
        "cursor-pointer outline-none focus-visible:ring-3",
        look === "photo"
          ? "transition-transform hover:scale-110 focus-visible:ring-white motion-reduce:transition-none"
          : "hover:bg-secondary focus-visible:ring-ring/50",
      )}
    >
      <HeartLabel isSaved={isSaved} isNew={isNew} look={look} />
    </button>
  );
}

function HeartLabel({ isSaved, isNew, look }: { isSaved: boolean; isNew?: boolean; look?: Props["look"] }) {
  if (look === "text") {
    return (
      <>
        <Heart className={cn("size-4", isSaved && "fill-[#e0244e] stroke-[#e0244e]", isNew && "heart-pop")} aria-hidden />
        {isSaved ? "Saved" : "Save"}
      </>
    );
  }
  return (
    <Heart
      className={cn("size-6 stroke-white", isSaved ? "fill-[#e0244e]" : "fill-black/50", isNew && "heart-pop")}
      strokeWidth={1.75}
      aria-hidden
    />
  );
}
