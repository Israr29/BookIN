import Link from "next/link";

import { sortForVisitor } from "@/lib/nearby";
import { getDestinations } from "@/lib/places";
import { emptySearch, getSearchUrl } from "@/lib/search";
import type { Visitor } from "@/types";

export async function DestinationLinks({ visitor }: { visitor: Visitor }) {
  const destinations = sortForVisitor(await getDestinations(), visitor).slice(0, 18);
  if (destinations.length === 0) return null;

  return (
    <section className="mt-16 bg-muted px-5 pt-12 pb-4 md:px-6 lg:px-12">
      <h2 className="text-[1.375rem] font-medium tracking-[-0.02em]">Find your next stay</h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 border-t pt-8 sm:grid-cols-3 lg:grid-cols-6">
        {destinations.map((item) => (
          <li key={item.city}>
            <Link
              href={getSearchUrl({ ...emptySearch, where: item.city })}
              className="block text-sm leading-snug"
            >
              <span className="block font-medium">{item.city}</span>
              <span className="block text-muted-foreground">{item.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
