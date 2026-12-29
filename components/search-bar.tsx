"use client";

import { Search as SearchIcon, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useWhere, WhenPanel, WherePanel, WhoPanel } from "@/components/search-panels";
import type { Destination } from "@/lib/listings";
import { formatDates, formatGuests, getSearchUrl, type Search, type SearchType } from "@/lib/search";
import { cn } from "@/lib/utils";

type Section = "where" | "when" | "who";

// The wide search bar on tablets and computers.
export function SearchBar({
  initial,
  type,
  destinations,
  opensUp = false,
  startsOpen = false,
  onDone,
  onEscape,
}: {
  initial: Search;
  type: SearchType; // the tab that is open, so Hotels only finds hotels
  destinations: Destination[];
  opensUp?: boolean; // opens the panels above the bar, when there is no room below
  startsOpen?: boolean; // puts the cursor in "Where" right away
  onDone?: () => void;
  onEscape?: () => void; // Escape was pressed while no panel was open
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const whoRef = useRef<HTMLButtonElement>(null);
  const whenRef = useRef<HTMLButtonElement>(null);
  const [search, setSearch] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);

  const change = (changes: Partial<Search>) => setSearch((old) => ({ ...old, ...changes }));

  const where = useWhere({
    search,
    destinations,
    isOpen: open === "where",
    onChange: (where) => {
      change({ where });
      setOpen("where");
    },
    onPick: (city) => {
      change({ where: city });
      setOpen("when");
      whenRef.current?.focus();
    },
  });

  const startsOpenOnce = useRef(startsOpen);
  useEffect(() => {
    if (startsOpenOnce.current) inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Close the open panel when the visitor clicks somewhere else.
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!formRef.current?.contains(event.target as Node)) setOpen(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const sectionClass = (section: Section) =>
    cn(
      "relative flex h-full cursor-pointer flex-col justify-center rounded-full px-8 text-left outline-none",
      open === section
        ? "bg-background shadow-[0_3px_12px_rgba(0,0,0,0.15)]"
        : open
          ? "hover:bg-border"
          : "hover:bg-secondary",
    );
  const dividerClass = cn("h-8 w-px shrink-0 bg-border", open && "opacity-0");

  return (
    <form
      ref={formRef}
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        setOpen(null);
        router.push(getSearchUrl({ ...search, type }));
        onDone?.();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (!open) return onEscape?.();
        // The calendar and the guest buttons go away, so the cursor goes back to where it came from.
        const isInPanel = (event.target as Element).closest("[data-search-panel]");
        if (isInPanel) (open === "when" ? whenRef : whoRef).current?.focus();
        setOpen(null);
      }}
      className={cn(
        "relative mx-auto flex h-[66px] w-full max-w-[850px] items-center rounded-full border shadow-[0_3px_12px_rgba(0,0,0,0.1)]",
        open ? "bg-secondary" : "bg-background",
      )}
    >
      <div
        className={cn(sectionClass("where"), "min-w-0 basis-[36%] cursor-text")}
        onClick={() => inputRef.current?.focus()}
      >
        {/* The text box has its own name for screen readers, so they don't hear "Where" twice. */}
        <span className="text-xs font-medium" aria-hidden>
          Where
        </span>
        <input
          {...where.input}
          ref={inputRef}
          onFocus={() => setOpen("where")}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && open !== "where") setOpen("where");
            where.input.onKeyDown(event);
          }}
          className="w-full truncate bg-transparent pr-6 text-sm outline-none placeholder:text-muted-foreground"
        />
        {search.where && open === "where" && (
          <button
            type="button"
            aria-label="Clear destination"
            onClick={() => {
              change({ where: "" });
              inputRef.current?.focus();
            }}
            className="absolute right-4 flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-muted"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <span className={dividerClass} />

      <button
        ref={whenRef}
        type="button"
        aria-expanded={open === "when"}
        onFocus={() => setOpen((old) => (old === "where" ? null : old))}
        onClick={() => setOpen(open === "when" ? null : "when")}
        className={cn(sectionClass("when"), "min-w-0 basis-[28%] focus-visible:ring-3 focus-visible:ring-ring/50")}
      >
        <span className="text-xs font-medium">When</span>
        <span className={cn("truncate text-sm", !search.from && "text-muted-foreground")}>
          {formatDates(search) || "Add dates"}
        </span>
      </button>

      <span className={dividerClass} />

      <div className={cn(sectionClass("who"), "min-w-0 basis-[36%] px-0")}>
        <button
          ref={whoRef}
          type="button"
          aria-expanded={open === "who"}
          onClick={() => setOpen(open === "who" ? null : "who")}
          className="flex size-full cursor-pointer flex-col justify-center rounded-full pr-32 pl-8 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="text-xs font-medium">Who</span>
          <span className={cn("truncate text-sm", !search.adults && "text-muted-foreground")}>
            {formatGuests(search) || "Add guests"}
          </span>
        </button>
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-2 flex h-12 min-w-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-4 font-medium text-primary-foreground outline-none hover:bg-[#0b5f58] focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <SearchIcon className="size-4" strokeWidth={3} aria-hidden />
          {open && <span>Search</span>}
        </button>
      </div>

      {open && (
        <div
          data-search-panel
          className={cn(
            "absolute z-50 rounded-[2rem] bg-popover p-4 shadow-[0_8px_28px_rgba(0,0,0,0.2)]",
            opensUp ? "bottom-full mb-1.5" : "top-full mt-3",
            open === "where" && "left-0 w-[26rem]",
            open === "when" && "inset-x-0 p-6",
            open === "who" && "right-0 w-[26rem] px-6 py-4",
          )}
        >
          {open === "where" && (
            <WherePanel {...where.panel} />
          )}
          {open === "when" && <WhenPanel search={search} onChange={change} months={2} />}
          {open === "who" && <WhoPanel search={search} onChange={change} />}
        </div>
      )}
    </form>
  );
}
