"use client";

import { MapPin, Minus, Plus } from "lucide-react";
import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import type { Destination } from "@/lib/listings";
import {
  addGuest,
  canAdd,
  canRemove,
  toDate,
  toText,
  type GuestGroup,
  type Search,
} from "@/lib/search";

type PanelProps = {
  search: Search;
  onChange: (changes: Partial<Search>) => void;
};

export function WherePanel({
  search,
  destinations,
  onPick,
}: {
  search: Search;
  destinations: Destination[];
  onPick: (city: string) => void;
}) {
  const typed = search.where.toLowerCase();
  const matches = destinations.filter((item) =>
    `${item.city}, ${item.country}`.toLowerCase().includes(typed),
  );

  if (matches.length === 0) {
    return (
      <p className="px-4 py-6 text-sm text-muted-foreground">
        We don&apos;t have a place there yet. Try another city or country.
      </p>
    );
  }

  return (
    <div>
      <p className="px-4 pt-2 pb-1 text-xs font-medium">Suggested destinations</p>
      <ul className="max-h-80 overflow-y-auto overscroll-contain">
        {matches.map((item) => (
          <li key={item.city}>
            <button
              type="button"
              onClick={() => onPick(item.city)}
              className="flex w-full cursor-pointer items-center gap-4 rounded-xl px-4 py-2 text-left outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                <MapPin className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-medium">
                  {item.city}, {item.country}
                </span>
                <span className="block text-sm text-muted-foreground">{item.summary}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WhenPanel({ search, onChange, months }: PanelProps & { months: number }) {
  const [today] = useState(() => new Date());

  return (
    <Calendar
      mode="range"
      min={1}
      numberOfMonths={months}
      showOutsideDays={false}
      disabled={{ before: today }}
      defaultMonth={toDate(search.from) ?? today}
      selected={{ from: toDate(search.from), to: toDate(search.to) }}
      onSelect={(range) => onChange({ from: toText(range?.from), to: toText(range?.to) })}
      className="mx-auto [--cell-size:2.75rem] md:[&_.rdp-months]:gap-10"
    />
  );
}

const guestGroups: { key: GuestGroup; label: string; ages: string }[] = [
  { key: "adults", label: "Adults", ages: "Ages 13 or above" },
  { key: "children", label: "Children", ages: "Ages 2 – 12" },
  { key: "infants", label: "Infants", ages: "Under 2" },
];

type WhoPanelProps = PanelProps & { most?: number; fewestAdults?: number };

export function WhoPanel({ search, onChange, most, fewestAdults }: WhoPanelProps) {
  const buttonClass =
    "flex size-10 cursor-pointer items-center justify-center rounded-full bg-secondary outline-none hover:bg-border focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:text-foreground/25 disabled:hover:bg-secondary";

  return (
    <ul className="divide-y px-2">
      {guestGroups.map(({ key, label, ages }) => (
        <li key={key} className="flex items-center justify-between py-6 first:pt-3 last:pb-3">
          <div>
            <p className="font-medium">{label}</p>
            <p className="text-sm text-muted-foreground">{ages}</p>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label={label}>
            <button
              type="button"
              aria-label={`Fewer ${key}`}
              disabled={!canRemove(search, key, fewestAdults)}
              onClick={() => onChange({ [key]: search[key] - 1 })}
              className={buttonClass}
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="w-7 text-center tabular-nums" aria-live="polite">
              {search[key]}
            </span>
            <button
              type="button"
              aria-label={`More ${key}`}
              disabled={!canAdd(search, key, most)}
              onClick={() => onChange(addGuest(search, key))}
              className={buttonClass}
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
