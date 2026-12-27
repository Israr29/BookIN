"use client";

import { CircleUserRound, Heart, Luggage, Search, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { useAccount, useAccountTools } from "@/components/account-provider";
import { isListingPage } from "@/lib/search";
import { cn } from "@/lib/utils";

const explorePages = ["/", "/homes", "/hotels", "/search"];

// The bar at the bottom of the screen on phones.
export function BottomNav() {
  const pathname = usePathname();
  const isWishlist = pathname.startsWith("/wishlists");
  const isTrips = pathname.startsWith("/trips");
  // A home or hotel has its own bar there, with the price. Checkout needs none.
  if (isListingPage(pathname) || pathname.startsWith("/book/")) return null;
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center border-t px-2 bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Link href="/" className={getItemClass(explorePages.includes(pathname))}>
        <ItemContent icon={Search} label="Explore" active={explorePages.includes(pathname)} />
      </Link>
      <Link href="/wishlists" className={getItemClass(isWishlist)}>
        <ItemContent icon={Heart} label="Wishlists" active={isWishlist} />
      </Link>
      <Link href="/trips" className={getItemClass(isTrips)}>
        <ItemContent icon={Luggage} label="Trips" active={isTrips} />
      </Link>
      <Suspense fallback={<span className={getItemClass(false)} />}>
        <ProfileItem active={pathname === "/profile"} />
      </Suspense>
    </nav>
  );
}

function ProfileItem({ active }: { active: boolean }) {
  const { user } = useAccount();
  const { openLogin } = useAccountTools();
  return user ? (
    <Link href="/profile" className={getItemClass(active)}>
      <ItemContent icon={CircleUserRound} label="Profile" active={active} />
    </Link>
  ) : (
    <button type="button" onClick={() => openLogin()} className={getItemClass(active)}>
      <ItemContent icon={CircleUserRound} label="Log in" active={active} />
    </button>
  );
}

function getItemClass(active: boolean) {
  return cn(
    "flex h-16 max-w-26 flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem]",
    active ? "font-semibold text-foreground" : "text-muted-foreground",
  );
}

function ItemContent({ icon: Icon, label, active }: { icon: LucideIcon; label: string; active: boolean }) {
  return (
    <>
      <Icon className={cn("size-6", active && "text-primary")} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
      {label}
    </>
  );
}
