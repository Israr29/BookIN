import type { Metadata } from "next";
import { Lock } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Avatar } from "@/components/avatar";
import { DetailRow } from "@/components/detail-row";
import { TextField } from "@/components/form-parts";
import { LoginPrompt } from "@/components/login-prompt";
import { PersonalDetails } from "@/components/personal-details";
import { Button } from "@/components/ui/button";
import { getAccount } from "@/lib/account";
import { changeName, logOut, logOutEverywhere } from "@/lib/auth-actions";
import { getDetails } from "@/lib/details";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Profile | BookIN", robots: { index: false } };

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12 md:px-6">
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading your profile"
            className="h-96 animate-pulse rounded-3xl bg-muted"
          />
        }
      >
        <Profile />
      </Suspense>
    </main>
  );
}

async function Profile() {
  const { user, wishlists } = await getAccount();
  if (!user) return <LoginPrompt title="Profile" text="Log in to see your profile" />;

  const [session, details] = await Promise.all([getSession(), getDetails()]);
  const memberSince =
    session &&
    new Date(session.user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const savedCount = new Set(wishlists.flatMap((wishlist) => wishlist.listingIds)).size;

  return (
    <>
      <h1 className="text-[2rem] font-semibold tracking-tight">Profile</h1>
      <div className="mt-6 flex items-center gap-5 rounded-3xl border p-6 shadow-[0_6px_20px_rgba(0,0,0,0.08)] sm:gap-6 sm:p-8">
        <Avatar name={user.name} className="size-20 text-4xl sm:size-24" />
        <div className="min-w-0">
          <p className="truncate text-2xl font-semibold tracking-tight">{user.name}</p>
          {memberSince && <p className="mt-1 text-muted-foreground">Member since {memberSince}</p>}
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold">Account details</h2>
      <div className="mt-2 divide-y">
        <DetailRow label="Name" value={user.name} save={changeName}>
          <TextField
            label="Name"
            name="name"
            defaultValue={user.name}
            required
            maxLength={60}
            autoComplete="name"
            autoFocus
          />
        </DetailRow>
        <div className="py-5">
          <p className="font-medium">Email</p>
          <p className="mt-0.5 break-words text-muted-foreground">{user.email}</p>
        </div>
        {details && <PersonalDetails details={details} />}
        <div className="flex items-center justify-between gap-4 py-5">
          <div>
            <p className="font-medium">Wishlists</p>
            <p className="mt-0.5 text-muted-foreground">
              {savedCount === 1 ? "1 place saved" : `${savedCount} places saved`}
            </p>
          </div>
          <Link href="/wishlists" className="font-medium underline underline-offset-2">
            Open
          </Link>
        </div>
      </div>

      <p className="flex items-start gap-3 rounded-2xl bg-muted p-5 text-sm">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        {details
          ? "Your phone number, date of birth, address, emergency contact and private email are encrypted. Only you can see them on BookIN."
          : "We can't show your personal details right now. Please try again later."}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <form action={logOut}>
          <Button type="submit" variant="outline" size="xl" className="cursor-pointer border-foreground">
            Log out
          </Button>
        </form>
        <form action={logOutEverywhere}>
          <Button
            type="submit"
            variant="ghost"
            size="xl"
            className="cursor-pointer underline underline-offset-2"
          >
            Log out on all devices
          </Button>
        </form>
      </div>
    </>
  );
}
