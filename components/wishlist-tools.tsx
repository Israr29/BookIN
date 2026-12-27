"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { FormError, SubmitButton, TextField } from "@/components/form-parts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteWishlist, renameWishlist } from "@/lib/wishlist-actions";

const dialogProps = {
  overlayClassName: "bg-black/50 supports-backdrop-filter:backdrop-blur-none",
  className: "gap-0 rounded-4xl p-6 text-base sm:max-w-md sm:p-8",
};

// The Rename and Delete buttons on a wishlist's page.
export function WishlistTools({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameError, renameAction, isSaving] = useActionState(async (_: string, form: FormData) => {
    const result = await renameWishlist(id, String(form.get("name")));
    if (!result.ok) return result.error;
    setIsRenaming(false);
    return "";
  }, "");
  const [deleteError, deleteAction, isDeleting] = useActionState(async () => {
    const result = await deleteWishlist(id);
    if (!result.ok) return result.error;
    router.replace("/wishlists");
    return "";
  }, "");

  return (
    <div className="flex gap-2">
      <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
        <DialogTrigger render={<Button variant="outline" size="lg" className="cursor-pointer px-4" />}>
          <Pencil aria-hidden /> Rename
        </DialogTrigger>
        <DialogContent {...dialogProps}>
          <DialogTitle className="text-center text-lg font-semibold">Rename wishlist</DialogTitle>
          <form action={renameAction} className="mt-6 space-y-4">
            <TextField label="Name" name="name" defaultValue={name} required maxLength={50} autoFocus />
            <FormError>{renameError}</FormError>
            <SubmitButton pending={isSaving}>Save</SubmitButton>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" size="lg" className="cursor-pointer px-4" />}>
          <Trash2 aria-hidden /> Delete
        </DialogTrigger>
        <DialogContent {...dialogProps}>
          <DialogTitle className="text-center text-lg font-semibold">Delete this wishlist?</DialogTitle>
          <DialogDescription className="mt-3 mb-6 text-center text-base">
            {name} and the places saved in it will be removed for good.
          </DialogDescription>
          <form action={deleteAction} className="space-y-4">
            <FormError>{deleteError}</FormError>
            <SubmitButton pending={isDeleting}>Delete wishlist</SubmitButton>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
