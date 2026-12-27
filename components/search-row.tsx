"use client";

import type { ReactNode } from "react";

import { useSearchMap } from "@/components/search-map-state";

// One place in the list. Pointing at it lights up its price tag on the map, and the other
// way round.
export function SearchRow({ id, children }: { id: string; children: ReactNode }) {
  const { activeId, setActiveId } = useSearchMap();
  return (
    <li
      data-active={activeId === id || undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && setActiveId(id)}
      onPointerLeave={() => setActiveId("")}
      onFocus={() => setActiveId(id)}
      onBlur={() => setActiveId("")}
      className="group/row border-b py-5 first:pt-0 last:border-0"
    >
      {children}
    </li>
  );
}
