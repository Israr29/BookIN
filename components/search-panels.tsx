"use client";

import { MapPin, Minus, Plus } from "lucide-react";
import { useId, useState, type ChangeEvent, type KeyboardEvent } from "react";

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
import { cn } from "@/lib/utils";

type PanelProps = {
  search: Search;
  onChange: (changes: Partial<Search>) => void;
};

type WhereProps = {
  search: Search;
  destinations: Destination[];
  isOpen?: boolean; // false when the list is hidden
  onChange: (where: string) => void;
  onPick: (city: string) => void;
};

// A text box with a list of places below it. The arrow keys go through the list, Enter picks
// one, and screen readers hear which place is marked.
// Put "input" on the <input> and "panel" on <WherePanel>.
export function useWhere({ search, destinations, isOpen = true, onChange, onPick }: WhereProps) {
  const id = useId();
  const [marked, setMarked] = useState(-1); // -1: none
  const typed = search.where.toLowerCase();
  const matches = destinations.filter((item) => `${item.city}, ${item.country}`.toLowerCase().includes(typed));
  const active = isOpen && marked < matches.length ? marked : -1;

  function pick(city: string) {
    setMarked(-1);
    onPick(city);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || !isOpen || matches.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = active === -1 && step === -1 ? matches.length - 1 : (active + step + matches.length) % matches.length;
      setMarked(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault(); // picks the place instead of starting the search
      pick(matches[active].city);
    }
  }

  return {
    input: {
      role: "combobox",
      "aria-label": "Where do you want to go?",
      "aria-autocomplete": "list",
      "aria-expanded": isOpen && matches.length > 0,
      "aria-controls": isOpen && matches.length > 0 ? id : undefined,
      "aria-activedescendant": active >= 0 ? `${id}-${active}` : undefined,
      autoComplete: "off",
      value: search.where,
      placeholder: "Search destinations",
      onKeyDown,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setMarked(-1);
        onChange(event.target.value);
      },
    } as const,
    panel: { id, matches, active, onPick: pick },
  };
}

export function WherePanel({ id, matches, active, onPick }: ReturnType<typeof useWhere>["panel"]) {
  if (matches.length === 0) {
    return (
      <p role="status" className="px-4 py-6 text-sm text-muted-foreground">
        We don&apos;t have a place there yet. Try another city or country.
      </p>
    );
  }

  return (
    <div>
      <p className="px-4 pt-2 pb-1 text-xs font-medium" aria-hidden>
        Suggested destinations
      </p>
      <ul id={id} role="listbox" aria-label="Suggested destinations" className="max-h-80 overflow-y-auto overscroll-contain">
        {matches.map((item, index) => (
          <li
            key={item.city}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            onMouseDown={(event) => event.preventDefault()} // the text box keeps the focus
            onClick={() => onPick(item.city)}
            className={cn(
              "flex w-full cursor-pointer items-center gap-4 rounded-xl px-4 py-2 text-left hover:bg-muted",
              index === active && "bg-muted ring-2 ring-foreground ring-inset",
            )}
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
      startMonth={today}
      defaultMonth={toDate(search.from) ?? today}
      selected={{ from: toDate(search.from), to: toDate(search.to) }}
      onSelect={(range) => onChange({ from: toText(range?.from), to: toText(range?.to) })}
      // A day is 44 pixels wide. On a narrow phone the seven days share the width that is there:
      // the screen, minus the 1.5rem around the white box and the 1.5rem inside it.
      className="mx-auto max-md:w-[calc(100%+0.5rem)] max-md:max-w-90 max-md:p-0 max-[25rem]:-mx-1 [--cell-size:2.75rem] max-md:[--cell-size:min(2.75rem,calc((100vw-3rem)/7))] max-md:[&_.rdp-month]:items-center md:[&_.rdp-months]:gap-10"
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
