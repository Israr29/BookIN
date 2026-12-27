import type { ReactNode } from "react";

// A link that opens next to the page, so nobody loses what they were filling in.
export function NewTab({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" className="font-medium text-foreground underline underline-offset-2">
      {children}
    </a>
  );
}
