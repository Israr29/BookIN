"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

import { useReveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  note?: string; // a line below the title, which also makes the title larger
  trackClassName?: string; // for cards of another size
  children: ReactNode;
};

// A heading with a row of cards that scrolls sideways.
export function ListingRow({ title, note, trackClassName, children }: Props) {
  const row = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  useReveal(row);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const update = () =>
      setEdges({
        start: list.scrollLeft < 4,
        end: list.scrollLeft + list.clientWidth > list.scrollWidth - 4,
      });
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const go = (direction: number) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth, behavior: "smooth" });

  const arrowClass =
    "flex size-8 cursor-pointer items-center justify-center rounded-full bg-secondary outline-none hover:bg-border focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

  return (
    <section ref={row} className="mt-8 md:mt-10">
      <div className="flex items-center justify-between px-5 md:px-6 lg:px-12">
        <div>
          <h2 className={cn("font-semibold", note ? "text-2xl tracking-[-0.03em] md:text-3xl" : "text-lg tracking-[-0.01em] md:text-xl")}>
            {title}
          </h2>
          {note && <p className="mt-1 text-[#55514a]">{note}</p>}
        </div>
        {!(edges.start && edges.end) && (
          <div className="hidden gap-2 md:flex">
            <button type="button" aria-label="Scroll back" disabled={edges.start} onClick={() => go(-1)} className={arrowClass}>
              <ChevronLeft className="size-4" strokeWidth={2.5} aria-hidden />
            </button>
            <button type="button" aria-label="Scroll forward" disabled={edges.end} onClick={() => go(1)} className={arrowClass}>
              <ChevronRight className="size-4" strokeWidth={2.5} aria-hidden />
            </button>
          </div>
        )}
      </div>
      <ul
        ref={track}
        className={cn(
          "no-scrollbar mt-1 -mb-6 grid snap-x auto-cols-[max(44%,9.5rem)] grid-flow-col gap-3 overflow-x-auto scroll-px-5 px-5 pt-2 pb-7 sm:auto-cols-[30%] md:scroll-px-6 md:auto-cols-[calc((100%-2.25rem)/4)] md:px-6 lg:scroll-px-12 lg:px-12 xl:auto-cols-[calc((100%-3.75rem)/6)]",
          trackClassName,
        )}
      >
        {Children.map(children, (child) => (
          <li className="reveal-item snap-start">{child}</li>
        ))}
      </ul>
    </section>
  );
}
