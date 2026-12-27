import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center px-6 py-24 text-center">
      <h1 className="text-[2rem] font-semibold tracking-tight">We can&apos;t find this page</h1>
      <p className="mt-3 text-muted-foreground">
        The link may be wrong, or the page isn&apos;t built yet.
      </p>
      <Link href="/" className={buttonVariants({ size: "xl", className: "mt-8" })}>
        Go to the homepage
      </Link>
    </main>
  );
}
