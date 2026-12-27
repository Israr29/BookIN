"use client";

import { useActionState, useState } from "react";

import { FormError, SubmitButton, TextField } from "@/components/form-parts";
import { changeName } from "@/lib/auth-actions";

// The name row on the profile page. "Edit" turns it into a form.
export function NameForm({ name }: { name: string }) {
  const [isEditing, setIsEditing] = useState(false);
  const [error, action, pending] = useActionState(async (_: string, form: FormData) => {
    const result = await changeName(form);
    if (!result.ok) return result.error;
    setIsEditing(false);
    return "";
  }, "");

  return (
    <div className="py-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <dt className="font-medium">Name</dt>
          {!isEditing && <dd className="mt-0.5 truncate text-muted-foreground">{name}</dd>}
        </div>
        <button
          type="button"
          onClick={() => setIsEditing(!isEditing)}
          className="cursor-pointer font-medium underline underline-offset-2"
        >
          {isEditing ? "Cancel" : "Edit"}
        </button>
      </div>
      {isEditing && (
        <dd>
          <form action={action} className="mt-4 space-y-4">
            <TextField label="Name" name="name" defaultValue={name} required maxLength={60} autoComplete="name" autoFocus />
            <FormError>{error}</FormError>
            <SubmitButton pending={pending}>Save</SubmitButton>
          </form>
        </dd>
      )}
    </div>
  );
}
