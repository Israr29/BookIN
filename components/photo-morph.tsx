import { ViewTransition, type ReactNode } from "react";

// The photo on a card and the large photo on that place's own page share one name. When
// someone opens the place, the browser lets the first grow into the second.
export function PhotoMorph({ id, children }: { id: string; children: ReactNode }) {
  return (
    <ViewTransition name={`photo-${id}`} share="photo-morph" default="none">
      {children}
    </ViewTransition>
  );
}
