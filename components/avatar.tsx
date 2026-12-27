import { cn } from "@/lib/utils";

// The first letter of someone's name in a circle.
export function Avatar({ name, className }: { name: string; className?: string }) {
  const [letter = ""] = name;
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-foreground font-semibold text-background",
        className,
      )}
    >
      {letter.toUpperCase()}
    </span>
  );
}
