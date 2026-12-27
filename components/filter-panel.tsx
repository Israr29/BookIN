"use client";

import { useId, type ReactNode } from "react";

import { useSearchMap } from "@/components/search-map-state";
import { money } from "@/lib/listings";
import { allNeeds, amenityOfNeed, ratingChoices, type Search, type SearchType } from "@/lib/search";
import { allTripKinds, tripKinds } from "@/lib/trip-kinds";
import { cn } from "@/lib/utils";

type Props = { search: Search; onChange: (changes: Partial<Search>) => void };

const kinds: { value: SearchType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "homes", label: "Homes" },
  { value: "hotels", label: "Hotels" },
];

// All filters of the search page: at the left on computers, in a pop-up on smaller screens.
export function FilterPanel({ search, onChange }: Props) {
  return (
    <div className="divide-y [&>*]:py-6 [&>*:first-child]:pt-0">
      <PriceSlider maxPrice={search.maxPrice} onChange={(maxPrice) => onChange({ maxPrice })} />
      <Section title="Kind of place">
        <Choices options={kinds} value={search.type} onPick={(type) => onChange({ type })} />
      </Section>
      <Section title="Kind of trip">
        <div className="flex flex-wrap gap-2">
          {allTripKinds.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={search.kind === kind}
              onClick={() => onChange({ kind: search.kind === kind ? "" : kind })}
              className="h-9 cursor-pointer rounded-full border border-input px-3.5 text-sm font-medium outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {tripKinds[kind].name}
            </button>
          ))}
        </div>
      </Section>
      <Section title="What you need">
        {allNeeds.map((need) => (
          <label key={need} className="flex h-10 cursor-pointer items-center gap-3 text-[0.9375rem]">
            <input
              type="checkbox"
              checked={search.needs.includes(need)}
              onChange={(event) =>
                onChange({
                  needs: event.target.checked ? [...search.needs, need] : search.needs.filter((item) => item !== need),
                })
              }
              className="size-5 cursor-pointer accent-primary"
            />
            {amenityOfNeed[need]}
          </label>
        ))}
      </Section>
      <Section title="Guest rating">
        <Choices
          options={ratingChoices.map((value) => ({ value, label: value ? `${value}+` : "Any" }))}
          value={search.minRating}
          onPick={(minRating) => onChange({ minRating })}
        />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      {/* float: a legend otherwise ignores the space above it. */}
      <legend className="float-left mb-3 w-full font-semibold">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function Choices<Value extends string | number>({
  options,
  value,
  onPick,
}: {
  options: { value: Value; label: string }[];
  value: Value;
  onPick: (value: Value) => void;
}) {
  const name = useId();
  return (
    <div className="flex divide-x divide-input overflow-hidden rounded-xl border border-input">
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex h-10 flex-1 cursor-pointer items-center justify-center text-sm font-medium hover:bg-secondary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-focus-visible:ring-inset"
        >
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onPick(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

const step = 5;
const barCount = 14;

// The bars show how many places there are at each price. While the slider moves, the map
// follows at once. The list follows when the visitor lets go.
function PriceSlider({ maxPrice, onChange }: { maxPrice: number; onChange: (maxPrice: number) => void }) {
  const { pins, draftPrice, setDraftPrice } = useSearchMap();
  const prices = (pins ?? []).map((pin) => pin.price);
  const lowest = prices.length ? Math.ceil(Math.min(...prices) / step) * step : 0;
  const highest = prices.length ? Math.ceil(Math.max(...prices) / step) * step : 0;

  if (pins && highest <= lowest) {
    return (
      <Section title="Price per night">
        <p className="text-sm text-muted-foreground">
          {prices.length ? `About ${money(prices[0])} for every place here.` : "No places to compare."}
        </p>
      </Section>
    );
  }

  const chosen = draftPrice ?? (maxPrice || highest);
  const value = Math.min(Math.max(chosen, lowest), highest);
  const isAny = value === highest;
  const range = highest - lowest || 1;
  const part = pins ? (value - lowest) / range : 1;
  const bars = Array.from({ length: barCount }, () => 0);
  for (const price of prices) {
    const bar = Math.floor(((price - lowest) / range) * barCount);
    bars[Math.min(Math.max(bar, 0), barCount - 1)] += 1;
  }
  const tallest = Math.max(...bars, 1);
  const finish = () => {
    if (draftPrice === null) return;
    const next = draftPrice >= highest ? 0 : draftPrice;
    if (next === maxPrice) setDraftPrice(null);
    else onChange(next);
  };

  return (
    <Section title="Price per night">
      <div className="px-3">
        <div className="flex h-14 items-end gap-[3px]" aria-hidden>
          {bars.map((count, index) => (
            <span
              key={index}
              className={cn("flex-1 rounded-t-xs", (index + 0.5) / barCount <= part ? "bg-primary" : "bg-[#d5dedc]")}
              style={{ height: count ? `${Math.max((count / tallest) * 100, 8)}%` : 0 }}
            />
          ))}
        </div>
      </div>
      <input
        type="range"
        aria-label="Highest price per night"
        aria-valuetext={isAny ? "Any price" : `Up to ${money(value)}`}
        min={lowest}
        max={highest}
        step={step}
        value={value}
        disabled={!pins}
        onChange={(event) => setDraftPrice(Number(event.target.value))}
        onPointerUp={finish}
        onKeyUp={finish}
        onBlur={finish}
        className="price-slider"
        style={{ "--part": part } as React.CSSProperties}
      />
      <div className={cn("mt-3 flex justify-between font-semibold tabular-nums", !pins && "invisible")}>
        <p>
          <span className="block text-xs font-normal text-muted-foreground">From</span>
          {money(prices.length ? Math.min(...prices) : 0)}
        </p>
        <p className="text-right">
          <span className="block text-xs font-normal text-muted-foreground">Up to</span>
          {money(value)}
        </p>
      </div>
    </Section>
  );
}
