import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingRows, StayRows } from "@/components/stay-rows";

export const metadata: Metadata = {
  title: "Homes | BookIN",
  description: "Cabins, cottages, villas, houses and apartments, with photos, prices and free dates.",
  alternates: { canonical: "/homes" },
};

export default function HomesPage() {
  return (
    <main>
      <h1 className="sr-only">Homes</h1>
      <Suspense fallback={<LoadingRows />}>
        <StayRows withHotels={false} />
      </Suspense>
    </main>
  );
}
