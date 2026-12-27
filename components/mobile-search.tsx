"use client";

import { Search as SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { WhenPanel, WherePanel, WhoPanel } from "@/components/search-panels";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Destination } from "@/lib/listings";
import { emptySearch, formatDates, formatGuests, getSearchUrl, type Search, type SearchType } from "@/lib/search";

type Section = "where" | "when" | "who";

// On phones the search opens as a full page with one question at a time.
export function MobileSearch({
  initial,
  type,
  destinations,
}: {
  initial: Search;
  type: SearchType;
  destinations: Destination[];
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [section, setSection] = useState<Section>("where");
  const [search, setSearch] = useState(initial);

  const change = (changes: Partial<Search>) => setSearch((old) => ({ ...old, ...changes }));
  const summary = [initial.where, formatDates(initial), formatGuests(initial)]
    .filter(Boolean)
    .join(" · ");

  const closedRow = (name: Section, label: string, value: string) => (
    <button
      type="button"
      onClick={() => setSection(name)}
      className="flex h-14 w-full items-center justify-between rounded-2xl bg-background px-5 text-sm shadow-[0_1px_6px_rgba(0,0,0,0.12)]"
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-4 truncate font-medium">{value}</span>
    </button>
  );
  const openBox = "rounded-3xl bg-background p-4 shadow-[0_4px_18px_rgba(0,0,0,0.12)]";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          setSearch(initial);
          setSection("where");
        }
      }}
    >
      <DialogTrigger className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full border bg-background px-5 text-sm font-medium shadow-[0_3px_10px_rgba(0,0,0,0.1)]">
        <SearchIcon className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
        <span className="truncate">{summary || "Start your search"}</span>
      </DialogTrigger>
      <DialogContent className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-secondary p-0 sm:max-w-none">
        <DialogTitle className="px-5 py-5 text-base font-semibold">Search</DialogTitle>
        <div className="flex-1 space-y-3 overflow-y-auto px-3 pb-4">
          {section === "where" ? (
            <div className={openBox}>
              <label htmlFor="mobile-where" className="text-xl font-semibold">
                Where to?
              </label>
              <input
                id="mobile-where"
                value={search.where}
                autoComplete="off"
                placeholder="Search destinations"
                onChange={(event) => change({ where: event.target.value })}
                className="my-3 h-13 w-full rounded-xl border border-input px-4 text-base outline-none focus:border-foreground"
              />
              <WherePanel
                search={search}
                destinations={destinations}
                onPick={(city) => {
                  change({ where: city });
                  setSection("when");
                }}
              />
            </div>
          ) : (
            closedRow("where", "Where", search.where || "Anywhere")
          )}
          {section === "when" ? (
            <div className={openBox}>
              <p className="text-xl font-semibold">When&apos;s your trip?</p>
              <WhenPanel search={search} onChange={change} months={1} />
            </div>
          ) : (
            closedRow("when", "When", formatDates(search) || "Add dates")
          )}
          {section === "who" ? (
            <div className={openBox}>
              <p className="text-xl font-semibold">Who&apos;s coming?</p>
              <WhoPanel search={search} onChange={change} />
            </div>
          ) : (
            closedRow("who", "Who", formatGuests(search) || "Add guests")
          )}
        </div>
        <div className="flex items-center justify-between border-t bg-background px-5 py-3">
          <button
            type="button"
            onClick={() => {
              setSearch(emptySearch);
              setSection("where");
            }}
            className="py-2 font-medium underline"
          >
            Clear all
          </button>
          <Button
            size="xl"
            onClick={() => {
              setIsOpen(false);
              router.push(getSearchUrl({ ...search, type }));
            }}
          >
            <SearchIcon strokeWidth={3} aria-hidden /> Search
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
