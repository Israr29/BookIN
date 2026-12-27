import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ListingCard } from "@/components/listing-card";
import { LoginPrompt } from "@/components/login-prompt";
import { WishlistTools } from "@/components/wishlist-tools";
import { getAccount } from "@/lib/account";
import { getPlacesById } from "@/lib/places";

export const metadata: Metadata = { title: "Wishlist | BookIN", robots: { index: false } };

export default function WishlistPage({ params }: PageProps<"/wishlists/[id]">) {
  return (
    <main className="px-5 pt-8 pb-16 md:px-6 lg:px-12">
      <Suspense fallback={<div role="status" aria-label="Loading wishlist" className="h-9 w-40 animate-pulse rounded-md bg-muted" />}>
        <WishlistDetails params={params} />
      </Suspense>
    </main>
  );
}

async function WishlistDetails({ params }: Pick<PageProps<"/wishlists/[id]">, "params">) {
  const { id } = await params;
  const { user, wishlists } = await getAccount();
  if (!user) return <LoginPrompt title="Wishlists" text="Log in to see your wishlists" />;

  // Only looks through this person's own wishlists.
  const wishlist = wishlists.find((item) => item.id === id);
  if (!wishlist) notFound();
  const saved = await getPlacesById(wishlist.listingIds);

  return (
    <>
      <Link href="/wishlists" className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
        <ChevronLeft className="size-4" aria-hidden /> Wishlists
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 text-[2rem] font-semibold tracking-tight break-words">{wishlist.name}</h1>
        <WishlistTools id={wishlist.id} name={wishlist.name} />
      </div>
      {saved.length === 0 ? (
        <p className="mt-6 text-muted-foreground">Nothing here yet. Click the heart on a home or hotel to save it.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {saved.map((listing) => (
            <li key={listing.id}>
              <ListingCard listing={listing} size="large" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
