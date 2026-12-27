"use client";

import { useState, useTransition, type ReactNode } from "react";

import { FormError, SubmitButton } from "@/components/form-parts";
import type { FormResult } from "@/types";

type Props = {
  label: string;
  value?: string; // what the row shows, or nothing when it's empty
  save: (form: FormData) => Promise<FormResult>;
  remove?: () => Promise<FormResult>;
  children: ReactNode; // the form's text boxes
};

const linkClass =
  "cursor-pointer rounded-sm font-medium underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

// One line on the profile page. "Add" or "Edit" turns it into a form.
export function DetailRow({ label, value, save, remove, children }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<FormResult>) {
    startTransition(async () => {
      const result = await action();
      setError(result.ok ? "" : result.error);
      if (result.ok) setIsOpen(false);
    });
  }

  return (
    <div className="py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium">{label}</p>
          {!isOpen && <p className="mt-0.5 break-words text-muted-foreground">{value ?? "Not provided"}</p>}
        </div>
        <button
          type="button"
          aria-label={`${isOpen ? "Cancel" : value ? "Edit" : "Add"} ${label.toLowerCase()}`}
          onClick={() => {
            setIsOpen(!isOpen);
            setError("");
          }}
          className={linkClass}
        >
          {isOpen ? "Cancel" : value ? "Edit" : "Add"}
        </button>
      </div>
      {isOpen && (
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            run(() => save(form));
          }}
        >
          {children}
          <FormError>{error}</FormError>
          <SubmitButton pending={isPending}>Save</SubmitButton>
          {remove && value && (
            <p className="text-center text-sm">
              <button type="button" disabled={isPending} onClick={() => run(remove)} className={linkClass}>
                Remove
              </button>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
