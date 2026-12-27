"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { useAccount, useAccountTools } from "@/components/account-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logOut } from "@/lib/auth-actions";

const itemClass = "cursor-pointer px-3 py-2.5";

export function AccountMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open account menu"
        className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-secondary outline-none hover:bg-border focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Menu className="size-4" strokeWidth={2.25} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-56">
        <Suspense>
          <MenuItems />
        </Suspense>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MenuItems() {
  const { user } = useAccount();
  const { openLogin } = useAccountTools();
  const places = (
    <>
      <DropdownMenuItem className={itemClass} render={<Link href="/wishlists" />}>
        Wishlists
      </DropdownMenuItem>
      <DropdownMenuItem className={itemClass} render={<Link href="/trips" />}>
        Trips
      </DropdownMenuItem>
    </>
  );

  if (!user) {
    return (
      <>
        <DropdownMenuItem className={`${itemClass} font-semibold`} onClick={() => openLogin()}>
          Log in or sign up
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {places}
      </>
    );
  }
  return (
    <>
      {places}
      <DropdownMenuItem className={itemClass} render={<Link href="/profile" />}>
        Profile
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className={itemClass} onClick={() => logOut()}>
        Log out
      </DropdownMenuItem>
    </>
  );
}
