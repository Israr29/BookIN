"use client";

import type { ReactNode } from "react";

import { useSearchMap } from "@/components/search-map-state";
import { useMedia } from "@/lib/use-media";
import { cn } from "@/lib/utils";

// Around the list on the search page. While a new list loads, the old one turns pale and can't
// be clicked, so nobody takes it for the answer. Screen readers hear how many places there are.
export function SearchResultsArea({ children }: { children: ReactNode }) {
  const { summary, isLoading } = useSearchMap();
  return (
    <>
      <p role="status" className="sr-only">
        {isLoading ? "Updating the list" : summary}
      </p>
      <div className="relative">
        {isLoading && (
          <div aria-hidden className="sticky top-44 z-10 h-0 xl:top-28">
            <span className="mx-auto flex w-fit items-center gap-2.5 rounded-full border bg-background px-4 py-2 text-sm font-medium shadow-[0_3px_12px_rgba(0,0,0,0.15)]">
              <span className="size-3.5 rounded-full border-2 border-primary border-t-transparent motion-safe:animate-spin" />
              Updating the list
            </span>
          </div>
        )}
        <div aria-busy={isLoading} inert={isLoading} className={cn("transition-opacity", isLoading && "opacity-35")}>
          {children}
        </div>
      </div>
    </>
  );
}

// On phones and tablets the map lies over the list. Then the Tab key and screen readers skip
// what is behind it.
export function BehindMap({ children }: { children: ReactNode }) {
  const { isMapOpen } = useSearchMap();
  const isWide = useMedia("(min-width: 1024px)");
  return <div inert={isMapOpen && !isWide}>{children}</div>;
}
