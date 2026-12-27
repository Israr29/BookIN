"use client";

import type { ReactNode } from "react";

import { useAccountTools } from "@/components/account-provider";
import type { LoginStep } from "@/components/login-dialog";
import { Button } from "@/components/ui/button";

export function LoginButton({ next }: { next?: string }) {
  const { openLogin } = useAccountTools();
  return (
    <Button size="xl" className="cursor-pointer" onClick={() => openLogin("email", next)}>
      Log in or sign up
    </Button>
  );
}

// Looks like a normal link, for the footer.
export function LoginLink({ step, children }: { step: LoginStep; children: ReactNode }) {
  const { openLogin } = useAccountTools();
  return (
    <button type="button" onClick={() => openLogin(step)} className="cursor-pointer py-0.5 text-sm hover:underline">
      {children}
    </button>
  );
}
