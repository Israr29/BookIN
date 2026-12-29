"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { guardCounter, isPublicPage } from "@/lib/visit-counter";

let isLoaded = false;

// Ahrefs counts visits, without cookies. Its script only loads on public pages, and after React
// has started, so it can't change the page before React knows it. lib/visit-counter.ts takes
// the private parts out of what it sends. app/privacy/page.tsx says what Ahrefs gets.
export function VisitCounter() {
  const isPublic = isPublicPage(usePathname());

  useEffect(() => {
    if (!isPublic || isLoaded) return;
    isLoaded = true;
    guardCounter();
    const script = document.createElement("script");
    script.src = "https://analytics.ahrefs.com/analytics.js";
    script.dataset.key = "EIScPSSZKByNB9yzGHGSPg";
    script.async = true;
    document.head.append(script);
  }, [isPublic]);

  return null;
}
