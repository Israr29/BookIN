"use client";

import { useSyncExternalStore } from "react";

// True while the screen matches a CSS media query, such as "(min-width: 768px)". The server
// doesn't know the screen, so it is false until the page runs in the browser.
export function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}
