"use client";

import { useActionState } from "react";

import { FormError, SubmitButton } from "@/components/form-parts";
import { RollingMoney } from "@/components/rolling-money";
import { startCheckout } from "@/lib/trip-actions";

type Props = { listingId: string; query: string; total: number; code: string; isWaiting: boolean; onProblem: () => void };

export function PayForm({ listingId, query, total, code, isWaiting, onProblem }: Props) {
  const [error, action, isPending] = useActionState(async () => {
    const result = await startCheckout(listingId, query, total, code);
    if (result.ok) return "";
    onProblem();
    return result.error;
  }, "");

  return (
    <form action={action} className="space-y-4">
      <FormError>{error}</FormError>
      <SubmitButton pending={isPending || isWaiting}>
        <span>
          Pay <RollingMoney amount={total} />
        </span>
      </SubmitButton>
      <p className="text-sm text-muted-foreground">This is a practice site. Use a test card, no real money is charged.</p>
    </form>
  );
}
