"use client";

import { ChevronLeft, Share } from "lucide-react";
import { useRouter } from "next/navigation";

import { useAccountTools } from "@/components/account-provider";
import { cn } from "@/lib/utils";

// Goes to the page the visitor came from, such as their search results.
export function BackButton({ fallback, className }: { fallback: string; className: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className={className}
    >
      <ChevronLeft className="size-5" aria-hidden />
    </button>
  );
}

// Opens the phone's own share menu, or copies the link on computers.
export function ShareButton({ title, look }: { title: string; look: "icon" | "text" }) {
  const { showNote } = useAccountTools();

  async function share() {
    const url = window.location.href;
    try {
      if (look === "icon" && "share" in navigator) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        showNote("Link copied");
      }
    } catch (error) {
      // Closing the share menu also counts as an error. That one is fine.
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        showNote("Couldn't share. Copy the address from your browser instead.");
      }
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`Share ${title}`}
      className={cn(
        "flex cursor-pointer items-center justify-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        look === "icon"
          ? "size-9 rounded-full bg-background shadow-sm"
          : "h-9 gap-2 rounded-lg px-3 text-sm font-medium underline underline-offset-2 hover:bg-secondary",
      )}
    >
      <Share className="size-4" aria-hidden />
      {look === "text" && "Share"}
    </button>
  );
}
