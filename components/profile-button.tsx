"use client";

import { CircleUserRound } from "lucide-react";
import Link from "next/link";

import { useAccount, useAccountTools } from "@/components/account-provider";
import { Avatar } from "@/components/avatar";

const buttonClass =
  "flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

// Goes to the profile page, or opens the login pop-up for visitors.
export function ProfileButton() {
  const { user } = useAccount();
  const { openLogin } = useAccountTools();
  if (user) {
    return (
      <Link href="/profile" aria-label="Your profile" className={buttonClass}>
        <Avatar name={user.name} className="size-10 text-base" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => openLogin()}
      aria-label="Log in or sign up"
      className={`${buttonClass} cursor-pointer bg-secondary hover:bg-border`}
    >
      <CircleUserRound className="size-5" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
