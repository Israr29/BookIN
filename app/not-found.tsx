import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Page not found | BookIN" };

// The 404 page. The big number stands between two pictures: the whole sky behind it, and only
// the clouds in front of it. The styles and the movement are in app/globals.css.
export default function NotFound() {
  return (
    <main className="lost-sky">
      <Clouds name="sky" />
      <p aria-hidden className="lost-number">
        404
      </p>
      <Clouds name="clouds" />
      <div className="lost-text">
        <h1 className="text-[min(2.25rem,9.2vw)] leading-tight font-semibold tracking-[-0.035em] md:text-[3.25rem]">
          You flew past our map
        </h1>
        <p className="mt-2 px-5 text-base md:text-lg">There is no page up here. Let us bring you back to the ground.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5 px-4">
          <Link
            href="/"
            className={cn(buttonVariants({ size: "xl" }), "rounded-full bg-white px-5 text-[0.9375rem] sm:px-6 sm:text-base text-[#0b4f63] hover:bg-[#e8f4fb] focus-visible:ring-white")}
          >
            Go to the homepage
          </Link>
          <Link
            href="/search"
            className={cn(buttonVariants({ size: "xl" }), "rounded-full bg-[#0b4f63]/45 px-5 text-[0.9375rem] sm:px-6 sm:text-base text-white inset-ring-[1.5px] inset-ring-white hover:bg-[#0b4f63]/70 focus-visible:ring-white")}
          >
            Search places
          </Link>
        </div>
      </div>
    </main>
  );
}

function Clouds({ name }: { name: "sky" | "clouds" }) {
  return (
    <picture>
      <source media="(max-width: 47.99rem)" srcSet={`/lost/${name}-small.webp`} />
      <img src={`/lost/${name}.webp`} alt="" className={name === "sky" ? "lost-back" : "lost-front"} />
    </picture>
  );
}
