"use client";

import { List, Map as MapIcon, Star, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ListingLink } from "@/components/listing-link";
import { useFilters, useSearchMap } from "@/components/search-map-state";
import { closeGreeting } from "@/lib/ask-helper";
import { money, type Pin } from "@/lib/listings";
import type * as MapLibrary from "@/lib/search-map";
import { useMedia } from "@/lib/use-media";
import { cn } from "@/lib/utils";

type LoadedMap = { map: MapLibrary.Map; library: typeof MapLibrary };

const wideScreen = "(min-width: 1024px)";

// The map with price tags. On computers it stands next to the list. On phones and tablets
// a button at the bottom opens it, and only then it loads.
export function SearchMap() {
  const { pins, draftPrice, activeId, setActiveId, isMapOpen, setIsMapOpen, picked } = useSearchMap();
  const { search } = useFilters();
  const isWide = useMedia(wideScreen);
  const isShown = isWide || isMapOpen;
  const [wasShown, setWasShown] = useState(false);
  if (isShown && !wasShown) setWasShown(true);

  const box = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<LoadedMap | null>(null);
  const [problem, setProblem] = useState<"" | "picture" | "all">("");
  const [openId, setOpenId] = useState("");
  const [zoom, setZoom] = useState(0);

  const cheapEnough = (price: number) => (pins ?? []).filter((pin) => !price || pin.price <= price);
  const listed = cheapEnough(search.maxPrice);
  const area = listed.length ? listed : (pins ?? []); // what the map shows
  const visible = draftPrice === null ? listed : cheapEnough(draftPrice);
  const opened = visible.find((pin) => pin.id === openId);
  const canStart = wasShown && pins !== null;

  const start = useEffectEvent((library: typeof MapLibrary) => {
    if (!box.current) return null;
    const map = library.createMap(box.current, area, () => setProblem("picture"));
    map.on("click", () => setOpenId(""));
    map.on("zoom", () => setZoom(map.getZoom()));
    setZoom(map.getZoom());
    return map;
  });
  useEffect(() => {
    if (!canStart) return;
    let map: MapLibrary.Map | null = null;
    let isStopped = false;
    import("@/lib/search-map")
      .then((library) => {
        if (isStopped) return;
        map = start(library);
        if (map) setLoaded({ map, library });
      })
      // For example a browser without WebGL.
      .catch(() => setProblem("all"));
    return () => {
      isStopped = true;
      setLoaded(null);
      map?.remove();
    };
  }, [canStart]);

  // A new list moves the map to its places. Dragging the price slider doesn't.
  const areaIds = area.map((pin) => pin.id).join(" ");
  const fit = useEffectEvent(({ map, library }: LoadedMap) => {
    const isAnimated = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.resize(); // it had no size while it was hidden
    library.showAll(map, area, isAnimated);
  });
  useEffect(() => {
    if (loaded && isShown) fit(loaded);
  }, [loaded, areaIds, isShown]);

  // The bottom of the page is behind the open map too, so the Tab key skips it.
  const coversPage = isMapOpen && !isWide;
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!coversPage || !footer) return;
    footer.inert = true;
    return () => {
      footer.inert = false;
    };
  }, [coversPage]);

  function closeCard() {
    setOpenId("");
    document.querySelector<HTMLElement>(`[data-pin="${openId}"]`)?.focus({ preventScroll: true });
  }

  const withRoom = loaded ? loaded.library.findTagsWithRoom(visible, zoom) : [];
  const Icon = isMapOpen ? List : MapIcon;

  return (
    <>
      <section
        aria-label="Places on the map"
        className={cn(
          "z-20 bg-[#cbe2e6] lg:sticky lg:top-[97px] lg:block lg:h-[calc(100svh-97px)]",
          isMapOpen
            ? "max-lg:fixed max-lg:inset-x-0 max-lg:top-[153px] max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))] md:max-lg:top-[161px] md:max-lg:bottom-0"
            : "max-lg:hidden",
        )}
      >
        <div ref={box} className="search-map size-full" />
        {loaded &&
          visible.map((pin) => (
            <PriceTag
              key={pin.id}
              loaded={loaded}
              pin={pin}
              isActive={pin.id === activeId || pin.id === openId}
              isDot={!withRoom.includes(pin)}
              onPoint={setActiveId}
              onOpen={(id) => {
                setOpenId(id);
                closeGreeting();
              }}
            />
          ))}
        {problem && (
          <p
            role="status"
            className="absolute inset-x-4 top-4 mx-auto w-fit max-w-xs rounded-xl bg-background px-4 py-3 text-sm shadow-[0_2px_10px_rgba(0,0,0,0.15)]"
          >
            {problem === "picture"
              ? "The streets on the map can't load right now. The list and the prices still work."
              : "The map can't open in this browser. The list still works."}
          </p>
        )}
        {opened && <PlaceCard key={opened.id} pin={opened} onClose={closeCard} />}
      </section>

      {(pins?.length ?? 0) > 0 && (
        <button
          type="button"
          onClick={() => {
            setIsMapOpen(!isMapOpen);
            closeGreeting();
          }}
          className={cn(
            "fixed left-1/2 z-30 flex h-12 -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background shadow-[0_3px_12px_rgba(0,0,0,0.25)] outline-none focus-visible:ring-4 focus-visible:ring-ring/50 lg:hidden",
            // The places to compare are in a bar below it (components/compare-bar.tsx).
            picked.length > 0 && !isMapOpen
              ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))] md:bottom-26"
              : "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-6",
            // On a phone on its side, the card of a place needs the left part.
            isMapOpen && "[@media(max-height:32rem)]:max-lg:right-22 [@media(max-height:32rem)]:max-lg:left-auto [@media(max-height:32rem)]:max-lg:translate-x-0",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {isMapOpen ? "List" : "Map"}
        </button>
      )}
    </>
  );
}

type PriceTagProps = {
  loaded: LoadedMap;
  pin: Pin;
  isActive: boolean;
  isDot: boolean;
  onPoint: (id: string) => void;
  onOpen: (id: string) => void;
};

// MapLibre moves its tags itself. It gets an empty box, and React fills that with the button.
function PriceTag({ loaded, pin, isActive, isDot, onPoint, onOpen }: PriceTagProps) {
  const [box] = useState(() => document.createElement("div"));
  const { map, library } = loaded;
  const { longitude, latitude } = pin;

  useEffect(() => {
    const marker = new library.Marker({ element: box }).setLngLat([longitude, latitude]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, library, box, longitude, latitude]);

  return createPortal(
    <button
      type="button"
      data-pin={pin.id}
      aria-label={`${pin.name}, ${money(pin.price)} a night`}
      onClick={(event) => {
        event.stopPropagation(); // a click on the map itself closes the card
        onOpen(pin.id);
      }}
      onPointerEnter={(event) => event.pointerType === "mouse" && onPoint(pin.id)}
      onPointerLeave={() => onPoint("")}
      className={cn("price-tag", isActive ? "is-active" : isDot && "is-dot")}
    >
      <span>{money(pin.price)}</span>
    </button>,
    box,
  );
}

// Opens when someone clicks a price tag.
function PlaceCard({ pin, onClose }: { pin: Pin; onClose: () => void }) {
  return (
    <article className="absolute inset-x-4 bottom-21 z-10 mx-auto flex max-w-88 [@media(max-height:32rem)]:max-lg:right-auto [@media(max-height:32rem)]:max-lg:bottom-2 [@media(max-height:22rem)]:max-lg:max-w-72 [@media(max-height:22rem)]:max-lg:p-1.5 gap-3.5 rounded-3xl bg-background p-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.22)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 lg:bottom-9">
      <div className="relative size-26 [@media(max-height:22rem)]:max-lg:size-18 shrink-0 overflow-hidden rounded-2xl bg-muted">
        <Image src={pin.photoUrl} alt={pin.photoAlt} fill sizes="7rem" className="object-cover" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1 [@media(max-height:22rem)]:max-lg:py-0 pr-9 text-sm">
        <h3 className="truncate text-[0.9375rem] font-semibold">
          <ListingLink
            id={pin.id}
            href={pin.href}
            className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {pin.name}
          </ListingLink>
        </h3>
        <p className="truncate text-muted-foreground [@media(max-height:22rem)]:max-lg:hidden">{pin.place}</p>
        <p className="mt-1 inline-flex items-center gap-1">
          <Star className="size-[0.7em] fill-current" aria-hidden />
          <span className="sr-only">Rated</span>
          {pin.rating.toFixed(2)}
        </p>
        <p className="mt-auto">
          <span className="text-base font-semibold">{money(pin.price)}</span> a night
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-2 right-2 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <X className="size-4.5" aria-hidden />
      </button>
    </article>
  );
}
