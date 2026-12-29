"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { CompareWindow } from "@/components/compare-window";
import { useSearchMap } from "@/components/search-map-state";
import { Button } from "@/components/ui/button";
import { fewestToCompare, mostToCompare } from "@/lib/compare";
import { getTripQuery, readSearch } from "@/lib/search";
import { cn } from "@/lib/utils";

// The places that someone ticked, below the list of the search page.
export function CompareBar() {
  const { picked, setPicked, pins, isLoading, isMapOpen } = useSearchMap();
  const params = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const canCompare = picked.length >= fewestToCompare;
  const remove = (id: string) => setPicked(picked.filter((place) => place.id !== id));

  // The ticks stay when the search changes. Then the bar says which ones no longer fit it.
  const others = isLoading || !pins ? 0 : picked.filter((place) => !pins.some((pin) => pin.id === place.id)).length;

  if (picked.length === 0) return null;
  return (
    <>
      <section
        aria-label="Places to compare"
        className={cn(
          // On phones it sits above the links at the bottom. The space at the right is for
          // the trip helper's button, which is above the map on computers.
          "sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t bg-background pr-22 pl-5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] motion-safe:animate-in motion-safe:slide-in-from-bottom-6 motion-safe:fade-in-0 md:bottom-0 md:pl-6 lg:pr-6",
          isMapOpen && "max-lg:hidden",
        )}
      >
        <p role="status" className={cn("text-[0.8125rem] leading-snug text-muted-foreground", others > 0 && "pt-2.5")}>
          {others > 0 && (
            <>
              {others === picked.length ? "Picked in" : `${others} picked in`} an earlier search.{" "}
              <button
                type="button"
                onClick={() => setPicked([])}
                className="cursor-pointer rounded font-medium text-foreground underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Remove all
              </button>
            </>
          )}
        </p>
        <div className="flex h-18 items-center gap-2 md:h-20 md:gap-2.5">
          {Array.from({ length: mostToCompare }, (_, index) => {
            const place = picked[index];
            if (!place) {
              return (
                <span
                  key={index}
                  className="h-11 w-12 rounded-xl border-[1.5px] border-dashed border-input max-[359px]:hidden md:h-14 md:w-16"
                />
              );
            }
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => remove(place.id)}
                aria-label={`Remove ${place.name}`}
                className="group/pick relative h-11 w-9 cursor-pointer min-[360px]:w-12 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-in motion-safe:zoom-in-50 md:h-14 md:w-16"
              >
                <Image src={place.photoUrl} alt="" fill sizes="4rem" className="rounded-xl object-cover" />
                <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border bg-background group-hover/pick:bg-secondary">
                  <X className="size-3" strokeWidth={2.5} aria-hidden />
                </span>
              </button>
            );
          })}
          {canCompare ? (
            <Button size="xl" onClick={() => setIsOpen(true)} className="ml-auto h-11 cursor-pointer rounded-xl px-3 min-[360px]:px-4 md:h-12 md:px-6">
              Compare<span className="max-[374px]:sr-only">{picked.length}</span>
            </Button>
          ) : (
            <p className="ml-auto text-right text-sm leading-tight text-muted-foreground">Tick one more place</p>
          )}
        </div>
      </section>
      <CompareWindow
        isOpen={isOpen && canCompare}
        onOpenChange={setIsOpen}
        picked={picked}
        onRemove={remove}
        trip={getTripQuery(readSearch((key) => params.get(key)))}
      />
    </>
  );
}
