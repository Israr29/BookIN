"use client";

import { ChevronDown, MapPin } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { chooseCountry } from "@/lib/actions";

type Option = { code: string; name: string };

// Shows which country's places come first and lets the visitor change it.
export function CountryMenu({
  label,
  value,
  options,
  everywhere,
}: {
  label: string;
  value: string; // "" means automatic
  options: Option[];
  everywhere: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const itemClass = "cursor-pointer py-2 pl-3";

  // The button scrolls away with the page, so its list closes instead of sliding over the header.
  useEffect(() => {
    if (!isOpen) return;
    const close = () => setIsOpen(false);
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [isOpen]);

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger
        disabled={isPending}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      >
        <MapPin className="size-4" strokeWidth={1.75} aria-hidden />
        <span className="sr-only">Places shown first:</span>
        {label}
        <ChevronDown className="size-4" strokeWidth={1.75} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className="max-h-96 w-64 overscroll-contain">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(code: string) => startTransition(() => chooseCountry(code))}
        >
          <DropdownMenuRadioItem closeOnClick value="" className={itemClass}>
            Use my location
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem closeOnClick value={everywhere} className={itemClass}>
            Everywhere
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {options.map((option) => (
            <DropdownMenuRadioItem closeOnClick key={option.code} value={option.code} className={itemClass}>
              {option.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
