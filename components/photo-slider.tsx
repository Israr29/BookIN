"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

// Inside a card, the photo grows a little when the mouse is over the card.
const zoomClass =
  "transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none";

type Slide = { url: string; alt: string };

type Props = {
  slides: Slide[];
  sizes: string;
  // Opens all photos. With it, the arrows stay in view and a button shows
  // "1 / 3". Without it, the arrows appear when the mouse is over a card.
  onOpen?: () => void;
};

// Swipe with a finger, or use the arrows.
export function PhotoSlider({ slides, sizes, onOpen }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const go = (step: number) =>
    track.current?.scrollBy({ left: step * track.current.clientWidth, behavior: "smooth" });

  const arrowClass = cn(
    "absolute top-1/2 z-10 size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white",
    onOpen
      ? "flex"
      : "hidden opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:flex",
  );

  return (
    <>
      <div
        ref={track}
        onScroll={(event) =>
          setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))
        }
        className="no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto"
      >
        {slides.map((slide) => (
          <div key={slide.url} className="relative size-full shrink-0 snap-center overflow-hidden">
            <Image src={slide.url} alt={slide.alt} fill sizes={sizes} className={cn("object-cover", !onOpen && zoomClass)} />
          </div>
        ))}
      </div>
      {current > 0 && (
        <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={cn(arrowClass, "left-3")}>
          <ChevronLeft className="size-4" strokeWidth={2.5} aria-hidden />
        </button>
      )}
      {current < slides.length - 1 && (
        <button type="button" aria-label="Next photo" onClick={() => go(1)} className={cn(arrowClass, "right-3")}>
          <ChevronRight className="size-4" strokeWidth={2.5} aria-hidden />
        </button>
      )}
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Photo ${current + 1} of ${slides.length}. Show all photos`}
          className="absolute right-4 bottom-10 z-10 cursor-pointer rounded-md bg-black/65 px-3 py-1.5 text-xs font-medium text-white tabular-nums"
        >
          {current + 1} / {slides.length}
        </button>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
          {slides.map((slide, index) => (
            <span
              key={slide.url}
              className={cn("size-1.5 rounded-full bg-white", index !== current && "opacity-60")}
            />
          ))}
        </div>
      )}
    </>
  );
}
