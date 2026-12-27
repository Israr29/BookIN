import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginPrompt } from "@/components/login-prompt";
import { buttonVariants } from "@/components/ui/button";
import { WishlistCover } from "@/components/wishlist-cover";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { title: "Wishlists | BookIN", robots: { index: false } };

export default function WishlistsPage() {
  return (
    <main className="px-5 pt-10 pb-16 md:px-6 lg:px-12">
      <Suspense fallback={<div role="status" aria-label="Loading wishlists" className="h-9 w-40 animate-pulse rounded-md bg-muted" />}>
        <Wishlists />
      </Suspense>
    </main>
  );
}

async function Wishlists() {
  const { user, wishlists } = await getAccount();
  if (!user) return <LoginPrompt title="Wishlists" text="Log in to see your wishlists" />;

  return (
    <>
      <h1 className="text-[2rem] font-semibold tracking-tight">Wishlists</h1>
      {wishlists.length === 0 ? (
        <>
          <p className="mt-6 text-xl font-semibold">Create your first wishlist</p>
          <p className="mt-2 mb-6 text-muted-foreground">Click the heart on a home or hotel you like to save it here.</p>
          <Link href="/" className={buttonVariants({ size: "xl" })}>
            Find places
          </Link>
        </>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">
          {wishlists.map((wishlist) => (
            <li key={wishlist.id}>
              <Link
                href={`/wishlists/${wishlist.id}`}
                className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <WishlistCover photo={wishlist.cover} />
                <span className="mt-3 block truncate font-medium">{wishlist.name}</span>
                <span className="block text-sm text-muted-foreground">{wishlist.listingIds.length} saved</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
