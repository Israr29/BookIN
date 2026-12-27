"use client";

import { useActionState } from "react";

import { FormError, SubmitButton } from "@/components/form-parts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cancelTrip } from "@/lib/trip-actions";

// The "Cancel trip" button and the question it asks first.
export function CancelTrip({ tripId, refund }: { tripId: string; refund: string }) {
  const [error, action, isPending] = useActionState(async () => {
    const result = await cancelTrip(tripId);
    return result.ok ? "" : result.error;
  }, "");

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="xl" className="cursor-pointer" />}>Cancel trip</DialogTrigger>
      <DialogContent
        overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-none"
        className="gap-0 rounded-4xl p-6 text-base sm:max-w-md sm:p-8"
      >
        <DialogTitle className="text-center text-lg font-semibold">Cancel this trip?</DialogTitle>
        <DialogDescription className="mt-3 mb-6 text-center text-base">
          You get {refund} back on your card, and other guests can book these dates.
        </DialogDescription>
        <form action={action} className="space-y-4">
          <FormError>{error}</FormError>
          <SubmitButton pending={isPending}>Cancel trip</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
