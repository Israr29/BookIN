"use client";

import { ExternalLink, MapPin } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

type Props = { city: string; country: string; latitude: number; longitude: number };

// A free map from OpenStreetMap. It is large and tells OpenStreetMap who looks at it, so it
// only loads when the visitor asks for it.
export function AreaMap({ city, country, latitude, longitude }: Props) {
  const [isShown, setIsShown] = useState(false);
  // The corners of the area to show: left, bottom, right, top.
  const corners = [longitude - 0.06, latitude - 0.025, longitude + 0.06, latitude + 0.025];
  return (
    <>
      {isShown ? (
        <iframe
          // The button is gone now, so the map gets the keyboard's focus.
          ref={(map) => map?.focus({ preventScroll: true })}
          title={`Map of ${city}`}
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${corners.map((side) => side.toFixed(4)).join("%2C")}&layer=mapnik`}
          className="mt-5 h-80 w-full rounded-2xl border bg-muted md:h-[30rem]"
        />
      ) : (
        <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-2xl border bg-muted px-5 text-center">
          <MapPin className="size-7 text-primary" strokeWidth={1.75} aria-hidden />
          <p className="mt-3 font-medium">
            {city}, {country}
          </p>
          <Button size="xl" variant="outline" onClick={() => setIsShown(true)} className="mt-4 cursor-pointer rounded-full bg-background px-6">
            Show the map
          </Button>
          <p className="mt-3 text-sm text-muted-foreground">The map comes from OpenStreetMap.</p>
        </div>
      )}
      <a
        href={`https://www.openstreetmap.org/#map=13/${latitude}/${longitude}`}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-2"
      >
        Open a larger map <ExternalLink className="size-4" aria-hidden />
      </a>
    </>
  );
}
