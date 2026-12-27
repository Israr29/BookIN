import { BedDouble } from "lucide-react";

import type { Home } from "@/types";

// One box per bedroom. Our sample data only has totals, so this shares the beds
// out evenly, first bedroom first.
export function Bedrooms({ home }: { home: Home }) {
  const bedrooms = Array.from({ length: home.bedrooms }, (_, index) =>
    Math.floor(home.beds / home.bedrooms) + (index < home.beds % home.bedrooms ? 1 : 0),
  );
  return (
    <ul className="no-scrollbar mt-5 flex gap-4 overflow-x-auto max-md:-mx-5 max-md:px-5 md:grid md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
      {bedrooms.map((beds, index) => (
        <li key={index} className="min-w-40 flex-1 rounded-2xl md:min-w-0 border p-5">
          <span className="flex gap-2">
            {Array.from({ length: beds }, (_, bed) => (
              <BedDouble key={bed} className="size-7" strokeWidth={1.5} aria-hidden />
            ))}
          </span>
          <h3 className="mt-4 font-medium">{bedrooms.length === 1 ? "Bedroom" : `Bedroom ${index + 1}`}</h3>
          <p className="text-sm text-muted-foreground">{beds === 1 ? "1 bed" : `${beds} beds`}</p>
        </li>
      ))}
    </ul>
  );
}
