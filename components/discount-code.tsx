"use client";

import { useEffect, useRef, useState } from "react";

import { Coupon } from "@/components/discount-card";
import { FormError } from "@/components/form-parts";
import type { Discount, Offer } from "@/lib/booking";
import { checkCode } from "@/lib/trip-actions";
import type { Booking } from "@/lib/use-booking";

type Props = {
  booking: Booking;
  offer: Offer | null; // the discount that everyone may see
  discount: Discount | null; // the one that our server has checked
  onChecked: (discount: Discount) => void;
};

// The coupon on the checkout page. Guests tear it here or earlier, on the page of the home or
// hotel. Either way the code is in the address, and our server checks it before it counts.
export function CheckoutCoupon({ booking, offer, discount, onChecked }: Props) {
  const { listing, code, change } = booking;
  const [error, setError] = useState("");
  const asked = useRef("");

  useEffect(() => {
    if (!code || discount || asked.current === code) return;
    asked.current = code;
    checkCode(listing.id, code)
      .catch(() => null)
      .then((result) => {
        asked.current = "";
        if (result?.discount) return onChecked(result.discount);
        setError(result?.error ?? "No connection. Please try again.");
        change({ code: "" }); // the coupon is whole again
      });
  }, [code, discount, listing.id, change, onChecked]);

  const shown = discount ?? offer;
  return (
    <div className="space-y-2 empty:hidden">
      {shown && (
        <Coupon
          discount={shown}
          city={listing.city}
          isUsed={code !== ""}
          onChange={(isUsed) => {
            setError("");
            change({ code: isUsed ? shown.code : "" });
          }}
        />
      )}
      <FormError>{error}</FormError>
    </div>
  );
}
