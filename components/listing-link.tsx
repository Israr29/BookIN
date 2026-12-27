"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { rememberPhoto } from "@/lib/opened-photo";

// The link on a card. Its photo then grows into the page of the home or hotel.
export function ListingLink({ id, onClick, ...props }: Omit<ComponentProps<typeof Link>, "id"> & { id: string }) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        rememberPhoto(id, event.currentTarget.closest("article")?.querySelector("img"));
        onClick?.(event);
      }}
    />
  );
}
