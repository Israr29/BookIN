"use client";

import { useEffect, useRef, type ComponentProps, type RefObject } from "react";

// Lets a part of the page appear softly the first time someone scrolls to it (see
// "data-reveal" in app/globals.css). Only parts below the screen start hidden, so
// nothing flashes on load, and the page is complete without JavaScript too.
export function useReveal(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = "waiting";
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Also true when someone jumps past it, for example with the End key.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        element.dataset.reveal = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, [ref]);
}

export function Reveal(props: Omit<ComponentProps<"div">, "ref">) {
  const box = useRef<HTMLDivElement>(null);
  useReveal(box);
  return <div ref={box} {...props} />;
}
