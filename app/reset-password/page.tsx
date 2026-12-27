import type { Metadata } from "next";

import { NewPasswordForm } from "@/components/new-password-form";

export const metadata: Metadata = { title: "New password | BookIN", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-20">
      <h1 className="mb-8 text-[2rem] font-semibold tracking-tight">Choose a new password</h1>
      <NewPasswordForm />
    </main>
  );
}
