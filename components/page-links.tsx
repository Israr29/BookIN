import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type Props = {
  url: string; // the address of page 1
  page: number;
  pageCount: number;
};

// "1 2 3" under the search results. With many pages it shows the first, the
// last and the ones around the current page.
export function PageLinks({ url, page, pageCount }: Props) {
  if (pageCount < 2) return null;

  const getUrl = (number: number) => {
    if (number === 1) return url;
    return `${url}${url.includes("?") ? "&" : "?"}page=${number}`;
  };
  const numbers = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (number) => number === 1 || number === pageCount || Math.abs(number - page) <= 1,
  );
  const circle =
    "flex size-10 items-center justify-center rounded-full text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-1">
      {page > 1 && (
        <Link href={getUrl(page - 1)} aria-label="Previous page" className={cn(circle, "hover:bg-muted")}>
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      )}
      {numbers.map((number, index) => (
        <span key={number} className="flex items-center gap-1">
          {index > 0 && number - numbers[index - 1] > 1 && <span aria-hidden>…</span>}
          <Link
            href={getUrl(number)}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            className={cn(circle, number === page ? "bg-foreground text-background" : "hover:bg-muted")}
          >
            {number}
          </Link>
        </span>
      ))}
      {page < pageCount && (
        <Link href={getUrl(page + 1)} aria-label="Next page" className={cn(circle, "hover:bg-muted")}>
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </nav>
  );
}
