"use client";

import { useEffect, useRef, useState } from "react";

import { money } from "@/lib/listings";

const time = 900; // milliseconds

// A price that counts down or up to its new amount.
export function RollingMoney({ amount }: { amount: number }) {
  const [shown, setShown] = useState(amount);
  const last = useRef(amount);

  useEffect(() => {
    const from = last.current;
    if (from === amount) return;
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = isStill ? 1 : Math.min(Math.max((now - start) / time, 0), 1);
      last.current = Math.round(from + (amount - from) * (1 - (1 - part) ** 3));
      setShown(last.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [amount]);

  return (
    <>
      <span aria-hidden className="tabular-nums">
        {money(shown)}
      </span>
      <span className="sr-only">{money(amount)}</span>
    </>
  );
}
