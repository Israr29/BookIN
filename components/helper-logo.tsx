import { cn } from "@/lib/utils";

// The trip helper's logo: a BookIN house that is also a chat bubble, with a smile.
export function HelperLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("rounded-full", className)} aria-hidden>
      <rect width="100" height="100" fill="#14988a" />
      <path
        d="M44.6 23.6Q50 19 55.4 23.6L72.5 38.2Q76 41.2 76 46V62Q76 72 66 72H47L35.5 80.8Q32.5 83 32.5 79.3V72Q24 71 24 62V46Q24 41.2 27.5 38.2Z"
        fill="#fff"
      />
      <path d="M38 53Q50 64.5 62 53" fill="none" stroke="#14988a" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
