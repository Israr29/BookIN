"use client";

import { useActionState } from "react";

import { FormError, PasswordField, SubmitButton } from "@/components/form-parts";
import { setNewPassword } from "@/lib/auth-actions";

export function NewPasswordForm() {
  const [error, action, pending] = useActionState(async (_: string, form: FormData) => {
    // When it works, the server moves on to the profile page.
    const result = await setNewPassword(form);
    return result.ok ? "" : result.error;
  }, "");
  return (
    <form action={action} className="space-y-4">
      <PasswordField label="New password" autoComplete="new-password" minLength={8} autoFocus />
      <p className="px-1 text-xs text-muted-foreground">At least 8 characters</p>
      <FormError>{error}</FormError>
      <SubmitButton pending={pending}>Save password</SubmitButton>
    </form>
  );
}
