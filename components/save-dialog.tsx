"use client";

import { Plus } from "lucide-react";
import { Suspense, useActionState, useState, useTransition, type RefObject } from "react";

import { useAccount, useAccountTools, type SavingListing } from "@/components/account-provider";
import { FormError, SubmitButton, TextField } from "@/components/form-parts";
import { WishlistCover } from "@/components/wishlist-cover";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { createWishlist, saveListing } from "@/lib/wishlist-actions";
import type { Wishlist } from "@/types";

type Props = {
  listing: SavingListing | null;
  onClose: () => void;
  opener: RefObject<HTMLElement | null>; // gets the keyboard back when the pop-up closes
};

// Opens after someone clicks a heart: pick a wishlist or make a new one.
export function SaveDialog({ listing, onClose, opener }: Props) {
  return (
    <Dialog open={listing !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        finalFocus={opener}
        overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-none"
        className="max-h-[calc(100dvh-4rem)] no-scrollbar gap-0 overflow-y-auto rounded-4xl p-6 text-base sm:max-w-[30rem] sm:p-8"
      >
        <Suspense>{listing && <SaveSteps listing={listing} onClose={onClose} />}</Suspense>
      </DialogContent>
    </Dialog>
  );
}

function SaveSteps({ listing, onClose }: { listing: SavingListing; onClose: () => void }) {
  const { showNote } = useAccountTools();
  const { wishlists } = useAccount();
  const [isNaming, setIsNaming] = useState(wishlists.length === 0);
  const [error, setError] = useState("");
  const [isSaving, startSaving] = useTransition();
  const [name, setName] = useState(`${listing.city} trip`);
  const [nameError, createAction, isCreating] = useActionState(async () => {
    const result = await createWishlist(name, listing.id);
    if (!result.ok) return result.error;
    showNote(`Saved to ${name.trim()}`);
    onClose();
    return "";
  }, "");

  function save(wishlist: Wishlist) {
    startSaving(async () => {
      const result = await saveListing(listing.id, wishlist.id);
      if (!result.ok) return setError(result.error);
      showNote(`Saved to ${wishlist.name}`);
      onClose();
    });
  }

  if (isNaming) {
    return (
      <>
        <DialogTitle className="text-center text-lg font-semibold">Create wishlist</DialogTitle>
        <form action={createAction} className="mt-6 space-y-4">
          <TextField
            label="Name"
            required
            maxLength={50}
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <FormError>{nameError}</FormError>
          <SubmitButton pending={isCreating}>Create and save</SubmitButton>
        </form>
      </>
    );
  }

  return (
    <>
      <DialogTitle className="text-center text-lg font-semibold">Save to wishlist</DialogTitle>
      <ul className="mt-6 grid grid-cols-2 gap-4">
        {wishlists.map((wishlist) => (
          <li key={wishlist.id}>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => save(wishlist)}
              className="w-full cursor-pointer rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
            >
              <WishlistCover photo={wishlist.cover} />
              <span className="mt-2 block truncate px-1 text-sm font-medium">{wishlist.name}</span>
              <span className="block px-1 pb-1 text-xs text-muted-foreground">{wishlist.listingIds.length} saved</span>
            </button>
          </li>
        ))}
      </ul>
      <FormError>{error}</FormError>
      <button
        type="button"
        onClick={() => setIsNaming(true)}
        className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-foreground font-semibold outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden /> Create new wishlist
      </button>
    </>
  );
}
