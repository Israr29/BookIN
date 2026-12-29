"use client";

import Link from "next/link";

import { useAccount } from "@/components/account-provider";
import { LoginLink } from "@/components/login-button";
import { logOut } from "@/lib/auth-actions";

const linkClass = "inline-block cursor-pointer py-0.5 text-sm hover:underline";

const profile = (
  <li>
    <Link href="/profile" className={linkClass}>
      Profile
    </Link>
  </li>
);

// The links under "Your account". They wait for the account, so use them inside <Suspense>.
export function FooterAccount() {
  const { user } = useAccount();
  if (user) {
    return (
      <>
        {profile}
        <li>
          <button type="button" onClick={() => logOut()} className={linkClass}>
            Log out
          </button>
        </li>
      </>
    );
  }
  return (
    <>
      <li>
        <LoginLink step="signup">Sign up</LoginLink>
      </li>
      <li>
        <LoginLink step="login">Log in</LoginLink>
      </li>
      {profile}
    </>
  );
}

// While the account loads.
export const FooterAccountLoading = () => profile;
