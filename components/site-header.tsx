import { Suspense } from "react";

import { HeaderNav, HeaderNavFromUrl } from "@/components/header-nav";
import { sortForVisitor } from "@/lib/nearby";
import { getDestinations } from "@/lib/places";
import { emptySearch } from "@/lib/search";
import { getVisitor } from "@/lib/visitor";

export function SiteHeader() {
  // The visitor's country and the page address are only known once someone
  // opens the page. Until then, Next.js shows the same header without them.
  // Pages such as /wishlists/[id] don't know their own address ahead of time
  // either, so they start with an empty bar.
  return (
    <Suspense fallback={<div className="h-[89px] border-b md:h-[97px]" />}>
      <Suspense fallback={<HeaderForEveryone />}>
        <HeaderForVisitor />
      </Suspense>
    </Suspense>
  );
}

async function HeaderForEveryone() {
  return <HeaderNav destinations={await getDestinations()} search={emptySearch} />;
}

async function HeaderForVisitor() {
  const [visitor, destinations] = await Promise.all([getVisitor(), getDestinations()]);
  return <HeaderNavFromUrl destinations={sortForVisitor(destinations, visitor)} />;
}
