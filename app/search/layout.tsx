import { Suspense } from "react";

import { CompareBar } from "@/components/compare-bar";
import { FilterChips, FilterSidebar } from "@/components/search-filters";
import { SearchMap } from "@/components/search-map";
import { SearchMapState } from "@/components/search-map-state";
import { BehindMap, SearchResultsArea } from "@/components/search-results-area";

// The filters and the map stay on screen while the list between them changes.
// Computers get all three side by side, tablets the list and the map, phones one at a time.
export default function SearchLayout({ children }: LayoutProps<"/search">) {
  return (
    <SearchMapState>
      <main className="lg:grid lg:grid-cols-[minmax(0,1fr)_44%] xl:grid-cols-[18.5rem_minmax(0,1fr)_38%]">
        <aside
          aria-label="Filters"
          className="no-scrollbar sticky top-[97px] hidden h-[calc(100svh-97px)] overflow-y-auto border-r pt-6 pr-6 pl-12 xl:block xl:w-[18.5rem] xl:pl-8 2xl:pl-12"
        >
          <Suspense>
            <FilterSidebar />
          </Suspense>
        </aside>
        <div className="min-w-0">
          <div className="sticky top-[89px] z-20 h-16 border-b bg-background md:top-[97px] xl:hidden">
            <Suspense>
              <FilterChips />
            </Suspense>
          </div>
          <BehindMap>
            <div className="px-5 pt-5 pb-24 md:px-6 md:pb-16 xl:pt-6">
              <SearchResultsArea>{children}</SearchResultsArea>
            </div>
          </BehindMap>
          <Suspense>
            <CompareBar />
          </Suspense>
        </div>
        <div>
          <Suspense>
            <SearchMap />
          </Suspense>
        </div>
      </main>
    </SearchMapState>
  );
}
