import { useId } from "react";

import type { Discount } from "@/lib/booking";

// Like a stamp in a passport. It lands between the names and the amounts of the price
// table, so both stay readable.
export function DiscountStamp({ discount }: { discount: Discount }) {
  const circle = useId();
  const ring = `BookIN · ${discount.code} · `;
  return (
    <svg
      viewBox="0 0 172 172"
      fill="none"
      stroke="currentColor"
      aria-hidden
      className="discount-stamp pointer-events-none absolute top-1/2 left-[52%] w-[min(8.25rem,35%)] -translate-x-1/2 -translate-y-1/2"
    >
      <circle cx="86" cy="86" r="80" strokeWidth="5" />
      <circle cx="86" cy="86" r="54" strokeWidth="2.5" />
      <path id={circle} d="M86 147a61 61 0 1 1 .1 0" stroke="none" />
      <g fill="currentColor" stroke="none" fontWeight="600">
        {/* The words go around the ring twice, whatever the length of the code. */}
        <text fontSize="15.5" textLength="378" lengthAdjust="spacing">
          <textPath href={`#${circle}`}>{ring + ring}</textPath>
        </text>
        <text x="86" y="95" textAnchor="middle" fontSize="38" fontWeight="700" letterSpacing="-1">
          {discount.percent}%
        </text>
        <text x="86" y="113" textAnchor="middle" fontSize="16">
          off
        </text>
      </g>
    </svg>
  );
}
