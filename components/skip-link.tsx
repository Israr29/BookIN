"use client";

// Only shows when someone uses the Tab key. It moves there without putting "#content" in the
// address, because then the Back button had to go through one address more.
export function SkipLink() {
  return (
    <a
      href="#content"
      onClick={(event) => {
        event.preventDefault();
        const content = document.getElementById("content");
        content?.focus();
        content?.scrollIntoView();
      }}
      className="sr-only z-60 rounded-xl bg-foreground px-5 py-3 font-medium text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-5 focus:py-3"
    >
      Skip to content
    </a>
  );
}
