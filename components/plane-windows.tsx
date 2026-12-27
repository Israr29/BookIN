"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { isIntroOn, watchIntro } from "@/lib/intro";
import { cn } from "@/lib/utils";
import { isWelcomeOpen, watchWelcome } from "@/lib/welcome";

export type View = { id: string; city: string; country: string; url: string; photo: string };

const firstTurn = 6000; // how long the first places stay
const nextTurn = 7000;
const afterWelcome = 500; // the shades move right after the welcome card closes
const shadeTime = 700; // a little longer than the shade needs to close
const nextPhotoAfter = 2500; // the second photos wait until the page itself is there
const stagger = 280; // the windows follow each other

// Four plane windows. Their shades slide up when the page opens. Every few seconds they
// close and open again on another place.
export function PlaneWindows({ windows }: { windows: View[][] }) {
  // Nothing changes while someone is about to click.
  const [isHeld, setIsHeld] = useState(false);

  return (
    <ul
      onPointerEnter={(event) => event.pointerType === "mouse" && setIsHeld(true)}
      onPointerLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
      className="flex justify-center gap-6 overflow-x-clip py-1 lg:gap-12"
    >
      {windows.map((views, index) => (
        <PlaneWindow key={views[0].id} views={views} order={index} isHeld={isHeld} />
      ))}
    </ul>
  );
}

function PlaneWindow({ views, order, isHeld }: { views: View[]; order: number; isHeld: boolean }) {
  const [current, setCurrent] = useState(0);
  const [isClosed, setIsClosed] = useState(false);
  const isWaiting = useSyncExternalStore(watchWelcome, isWelcomeOpen, () => false);
  const isIntro = useSyncExternalStore(watchIntro, isIntroOn, () => false);
  const sawWelcome = useRef(false);
  const [hasNext, setHasNext] = useState(false);
  const count = views.length;

  useEffect(() => {
    if (isIntro || hasNext) return;
    const timer = setTimeout(() => setHasNext(true), nextPhotoAfter);
    return () => clearTimeout(timer);
  }, [isIntro, hasNext]);

  useEffect(() => {
    if (isWaiting) sawWelcome.current = true;
    if (isWaiting || isIntro || isHeld || count < 2) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: ReturnType<typeof setTimeout>;
    function close() {
      // Nobody is looking at a tab in the background.
      if (document.hidden) {
        timer = setTimeout(close, 1000);
        return;
      }
      setHasNext(true);
      setIsClosed(true);
      timer = setTimeout(open, shadeTime);
    }
    function open() {
      setCurrent((old) => (old + 1) % count);
      setIsClosed(false);
      timer = setTimeout(close, nextTurn);
    }
    timer = setTimeout(close, (sawWelcome.current ? afterWelcome : firstTurn) + order * stagger);
    sawWelcome.current = false;

    return () => {
      clearTimeout(timer);
      setIsClosed(false);
    };
  }, [isWaiting, isIntro, isHeld, count, order]);

  const { city, country, url } = views[current];

  return (
    <li className={cn("relative w-[max(var(--window),6.75rem)] shrink-0", order === 3 && "hidden xl:block")}>
      <div className="plane-frame mx-auto aspect-[0.702] w-(--window) rounded-full p-[7%]">
        <div className="plane-glass relative size-full overflow-hidden rounded-full bg-[#4a4d50]">
          {(hasNext ? views : views.slice(0, 1)).map((view, index) => (
            <Image
              key={view.id}
              src={view.photo}
              alt=""
              fill
              // The middle window is the largest thing on a phone, so it loads before all others.
              preload={index === 0 && order === 1}
              fetchPriority={index === 0 && order === 1 ? "high" : "low"}
              loading={index === 0 && order === 1 ? undefined : index === 0 && order < 3 ? "eager" : "lazy"}
              sizes="(min-width: 768px) 20rem, 13rem"
              className={cn("plane-view object-cover", index !== current && "opacity-0")}
            />
          ))}
          <div className="plane-shade absolute inset-0" data-closed={isClosed || undefined} style={{ animationDelay: `${150 + order * stagger}ms` }} />
          <div className="plane-rim pointer-events-none absolute inset-0 rounded-full" />
        </div>
      </div>
      <p className={cn("mt-2.5 text-center text-sm leading-snug transition-opacity duration-500 md:mt-3", isClosed && "opacity-0")}>
        {/* The after: part stretches the link over the whole window. */}
        <Link
          href={url}
          className="outline-none after:absolute after:inset-x-0 after:top-0 after:aspect-[0.702] after:rounded-full focus-visible:after:ring-4 focus-visible:after:ring-ring/60"
        >
          <span className="block text-[0.9375rem] font-semibold whitespace-nowrap">{city}</span>
          <span className="block whitespace-nowrap text-[#55514a]">{country}</span>
        </Link>
      </p>
    </li>
  );
}
