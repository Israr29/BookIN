import { homeLine, homeStroke, logoBox, wordShape } from "@/lib/logo";
import { cn } from "@/lib/utils";

const { x, y, width, height } = logoBox;

// The BookIN logo. Set its height with a class; it takes the color of the text around it.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} role="img" aria-label="BookIN" className={cn("w-auto", className)}>
      <path
        d={homeLine}
        fill="none"
        stroke="currentColor"
        strokeWidth={homeStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={wordShape} fill="currentColor" />
    </svg>
  );
}
