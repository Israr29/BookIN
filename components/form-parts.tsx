"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// A text box with its label inside, as on the login pop-up.
export function TextField({ label, className, children, ...props }: ComponentProps<"input"> & { label: string }) {
  const id = useId();
  return (
    <div className="relative">
      <input
        id={id}
        placeholder=" "
        {...props}
        className={cn(
          "peer h-14 w-full rounded-xl border border-input bg-background px-4 pt-5 pb-1 text-base outline-none focus:border-foreground focus:ring-1 focus:ring-foreground",
          className,
        )}
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute top-2 left-[17px] text-xs text-muted-foreground transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-xs motion-reduce:transition-none"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function PasswordField(props: ComponentProps<typeof TextField>) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <TextField name="password" required {...props} type={isVisible ? "text" : "password"} className="pr-13">
      <button
        type="button"
        onClick={() => setIsVisible(!isVisible)}
        aria-label={isVisible ? "Hide password" : "Show password"}
        className="absolute top-2 right-2 flex size-10 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </TextField>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  return (
    <p role="alert" className="text-sm text-destructive empty:hidden">
      {children}
    </p>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="xl" disabled={pending} className="w-full cursor-pointer rounded-xl font-semibold">
      {pending && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
