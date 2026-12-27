"use client";

import { Check } from "lucide-react";

import { useSearchMap } from "@/components/search-map-state";
import { closeGreeting } from "@/lib/ask-helper";
import { mostToCompare, type PickedPlace } from "@/lib/compare";

// Ticks a place in the list, to compare it with others.
export function CompareButton({ place }: { place: PickedPlace }) {
  const { picked, setPicked } = useSearchMap();
  const isPicked = picked.some((item) => item.id === place.id);
  const isFull = !isPicked && picked.length >= mostToCompare;

  function change() {
    setPicked(isPicked ? picked.filter((item) => item.id !== place.id) : [...picked, place]);
    closeGreeting(); // its messages would cover the bar
  }

  return (
    // z-10 puts it above the link that covers the whole card.
    <label
      title={isFull ? `You can compare ${mostToCompare} places at a time` : undefined}
      className="relative z-10 flex h-8.5 cursor-pointer items-center gap-2 rounded-lg border border-input bg-background pr-3 pl-2 text-[0.8125rem] font-medium transition-colors select-none hover:border-foreground has-checked:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-default has-disabled:border-border has-disabled:text-muted-foreground"
    >
      <input
        type="checkbox"
        checked={isPicked}
        disabled={isFull}
        onChange={change}
        aria-label={`Compare ${place.name}`}
        className="peer sr-only"
      />
      <span className="flex size-4.5 items-center justify-center rounded-[0.3125rem] border-[1.5px] border-foreground/50 text-white peer-disabled:border-input peer-checked:border-primary peer-checked:bg-primary [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100">
        <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
      </span>
      Compare
    </label>
  );
}
