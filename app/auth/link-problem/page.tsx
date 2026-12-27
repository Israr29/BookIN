import type { Metadata } from "next";

import { LoginButton } from "@/components/login-button";

export const metadata: Metadata = { title: "Link problem | BookIN", robots: { index: false } };

export default function LinkProblemPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center px-6 py-24 text-center">
      <h1 className="text-[2rem] font-semibold tracking-tight">This link didn&apos;t work</h1>
      <p className="mt-3 mb-8 text-muted-foreground">
        Each link works once, for one hour, in the browser where you asked for it. If you already
        confirmed your email, just log in.
      </p>
      <LoginButton />
    </main>
  );
}
