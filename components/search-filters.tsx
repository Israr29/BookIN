"use client";

import { SlidersHorizontal, Star, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { FilterPanel } from "@/components/filter-panel";
import { useFilters, useSearchMap } from "@/components/search-map-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { money } from "@/lib/listings";
import { noFilters, type Need, type Search } from "@/lib/search";
import { tripKinds } from "@/lib/trip-kinds";
import { cn } from "@/lib/utils";

const countFilters = (search: Search) =>
  Number(search.type !== "all") + Number(search.kind !== "") + Number(search.maxPrice > 0) + search.needs.length + Number(search.minRating > 0);

// The filters at the left, on computers.
export function FilterSidebar() {
  const { search, change } = useFilters();
  return (
    <>
      <div className="mb-5 flex h-7 items-center justify-between">
        <h2 className="text-lg font-semibold">Filters</h2>
        {countFilters(search) > 0 && <ClearButton onClick={() => change(noFilters)} />}
      </div>
      <FilterPanel search={search} onChange={change} />
    </>
  );
}

// The row of buttons above the list, on phones and tablets.
export function FilterChips() {
  const { search, change } = useFilters();
  const { pins, draftPrice } = useSearchMap();
  const [isOpen, setIsOpen] = useState(false);

  const count = countFilters(search);
  const maxPrice = draftPrice ?? search.maxPrice;
  const total = (pins ?? []).filter((pin) => !maxPrice || pin.price <= maxPrice).length;
  const toggle = (need: Need) =>
    change({ needs: search.needs.includes(need) ? search.needs.filter((item) => item !== need) : [...search.needs, need] });

  return (
    <>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-3 md:px-6">
        <Chip onClick={() => setIsOpen(true)}>
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters
          {count > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {count}
            </span>
          )}
        </Chip>
        {search.kind && (
          <Chip isOn onClick={() => change({ kind: "" })}>
            <span className="sr-only">Remove</span>
            {tripKinds[search.kind].name}
            <X className="size-4" aria-hidden />
          </Chip>
        )}
        <Chip isOn={search.maxPrice > 0} onClick={() => setIsOpen(true)}>
          {search.maxPrice ? `Up to ${money(search.maxPrice)}` : "Price"}
        </Chip>
        <Chip isOn={search.needs.includes("pool")} isSwitch onClick={() => toggle("pool")}>
          Pool
        </Chip>
        <Chip isOn={search.needs.includes("wifi")} isSwitch onClick={() => toggle("wifi")}>
          Wifi
        </Chip>
        <Chip isOn={search.minRating === 4.8} isSwitch onClick={() => change({ minRating: search.minRating === 4.8 ? 0 : 4.8 })}>
          <Star className="size-3 fill-current" aria-hidden />
          4.8 and up
        </Chip>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="top-auto bottom-0 left-0 flex max-h-[88dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-clip rounded-t-3xl rounded-b-none p-0 text-base sm:max-w-none md:top-1/2 md:bottom-auto md:left-1/2 md:max-w-md md:-translate-1/2 md:rounded-3xl">
          <DialogTitle className="border-b px-5 py-5.5 text-center font-semibold">Filters</DialogTitle>
          <div className="no-scrollbar relative flex-1 overflow-y-auto px-5 py-6">
            <FilterPanel search={search} onChange={change} />
          </div>
          <div className="flex items-center justify-between border-t px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <ClearButton onClick={() => change(noFilters)} disabled={count === 0} />
            <Button size="xl" onClick={() => setIsOpen(false)}>
              {total === 0 ? "No places" : `Show ${total} ${total === 1 ? "place" : "places"}`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ClearButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="cursor-pointer rounded-md py-1 text-sm font-medium underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-40"
    >
      Clear all
    </button>
  );
}

type ChipProps = { isOn?: boolean; isSwitch?: boolean; onClick: () => void; children: ReactNode };

function Chip({ isOn = false, isSwitch, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSwitch ? isOn : undefined}
      className={cn(
        "flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isOn ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}
