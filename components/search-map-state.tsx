"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useOptimistic, useState, useTransition, type ReactNode, type TransitionStartFunction } from "react";

import type { PickedPlace } from "@/lib/compare";
import type { Pin } from "@/lib/listings";
import { getSearchUrl, readSearch, type Search } from "@/lib/search";

// What the filters, the list and the map on the search page share. It lives in the page's
// layout, so the map stays while a new list loads.
type State = {
  pins: Pin[] | null; // null until the first list has loaded
  setPins: (pins: Pin[]) => void;
  summary: string; // such as "3 places in Karachi"
  setSummary: (summary: string) => void;
  isLoading: boolean; // a filter changed and the new list isn't here yet
  startLoading: TransitionStartFunction;
  activeId: string; // the place under the mouse, in the list or on the map
  setActiveId: (id: string) => void;
  draftPrice: number | null; // while someone drags the price slider
  setDraftPrice: (price: number | null) => void;
  isMapOpen: boolean; // on phones and tablets the map covers the list
  setIsMapOpen: (isOpen: boolean) => void;
  picked: PickedPlace[]; // the places to compare. They stay while the filters change
  setPicked: (picked: PickedPlace[]) => void;
};

const StateContext = createContext<State | null>(null);

export function SearchMapState({ children }: { children: ReactNode }) {
  const [pins, setPins] = useState<Pin[] | null>(null);
  const [summary, setSummary] = useState("");
  const [isLoading, startLoading] = useTransition();
  const [activeId, setActiveId] = useState("");
  const [draftPrice, setDraftPrice] = useState<number | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [picked, setPicked] = useState<PickedPlace[]>([]);
  return (
    <StateContext
      value={{
        pins,
        setPins,
        summary,
        setSummary,
        isLoading,
        startLoading,
        activeId,
        setActiveId,
        draftPrice,
        setDraftPrice,
        isMapOpen,
        setIsMapOpen,
        picked,
        setPicked,
      }}
    >
      {children}
    </StateContext>
  );
}

export function useSearchMap() {
  const state = useContext(StateContext);
  if (!state) throw new Error("useSearchMap only works on the search page.");
  return state;
}

// The page gives the map its places, and screen readers their summary, through this. It shows nothing itself.
export function PutOnMap({ pins, summary }: { pins: Pin[]; summary: string }) {
  const { setPins, setSummary } = useSearchMap();
  useEffect(() => {
    setPins(pins);
    setSummary(summary);
  }, [pins, summary, setPins, setSummary]);
  return null;
}

// The filters live in the page address, so a link or the Back button brings them back.
export function useFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { setDraftPrice, startLoading } = useSearchMap();
  // Shows a new choice right away, before the new list is there.
  const [search, setSearch] = useOptimistic(readSearch((key) => params.get(key)));

  function change(changes: Partial<Search>) {
    const next = { ...search, ...changes };
    startLoading(() => {
      setSearch(next);
      setDraftPrice(null);
      if (pathname === "/search") router.replace(getSearchUrl(next), { scroll: false });
    });
    window.scrollTo({ top: 0 });
  }

  return { search, change };
}
