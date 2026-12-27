import { ExternalLink } from "lucide-react";

import type { Listing } from "@/types";

// A free map from OpenStreetMap. It loads when the visitor scrolls near it.
export function AreaMap({ listing }: { listing: Listing }) {
  const { latitude, longitude, city } = listing;
  // The corners of the area to show: left, bottom, right, top.
  const corners = [longitude - 0.06, latitude - 0.025, longitude + 0.06, latitude + 0.025];
  return (
    <>
      <iframe
        title={`Map of ${city}`}
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${corners.map((side) => side.toFixed(4)).join("%2C")}&layer=mapnik`}
        loading="lazy"
        className="mt-5 h-80 w-full rounded-2xl border bg-muted md:h-[30rem]"
      />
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
