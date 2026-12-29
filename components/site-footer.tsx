import Link from "next/link";
import { Suspense } from "react";

import { FooterAccount, FooterAccountLoading } from "@/components/footer-account";
import { legalPages } from "@/data/legal";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Homes", href: "/homes" },
      { label: "Hotels", href: "/hotels" },
    ],
  },
  {
    title: "Your account",
    links: "account", // depends on who is logged in
  },
  {
    title: "Your trips",
    links: [
      { label: "Trips", href: "/trips" },
      { label: "Wishlists", href: "/wishlists" },
    ],
  },
  { title: "Rules and privacy", links: legalPages },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-muted px-5 pt-12 pb-28 md:px-6 md:pb-8 lg:px-12">
      <div className="grid gap-8 border-t pt-12 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="text-sm font-medium">{column.title}</h2>
            <ul className="mt-3 space-y-2">
              {column.links === "account" ? (
                <Suspense fallback={<FooterAccountLoading />}>
                  <FooterAccount />
                </Suspense>
              ) : (
                column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="inline-block py-0.5 text-sm hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-12 border-t pt-6 text-sm">
        © 2026 BookIN <span aria-hidden>·</span> A learning project with sample listings. No real
        bookings are made.
      </p>
    </footer>
  );
}
