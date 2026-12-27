import Link from "next/link";
import type { ReactNode } from "react";

import { legal, legalPages, missingNames, type LegalDetail } from "@/data/legal";

type Props = { title: string; intro: string; children: ReactNode };

const isDraft = Object.keys(missingNames).some((name) => !legal[name as LegalDetail]);

// The shared layout of the privacy, terms, cookies and cancellation pages.
export function LegalPage({ title, intro, children }: Props) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 md:px-6">
      <h1 className="text-[2rem] font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {legal.updatedOn}</p>
      <p className="mt-6 text-lg leading-relaxed">{intro}</p>
      {isDraft && (
        <p className="mt-6 rounded-2xl bg-muted p-5 text-sm">
          <span className="font-semibold">This page is a draft.</span> Details that are still missing look like this:{" "}
          <Missing>a missing detail</Missing>
        </p>
      )}
      <div className="leading-relaxed [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
      <nav aria-label="Rules and privacy" className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t pt-6 text-sm">
        {legalPages.map((page) => (
          <Link key={page.href} href={page.href} className="py-0.5 underline underline-offset-2">
            {page.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}

function Missing({ children }: { children: ReactNode }) {
  return <mark className="rounded bg-accent text-accent-foreground">[{children}]</mark>;
}

// Shows a detail from data/legal.ts, or says that it is missing.
export function Detail({ name }: { name: LegalDetail }) {
  const value = legal[name];
  if (!value) return <Missing>{missingNames[name]}: not added yet</Missing>;
  return name === "email" ? <a href={`mailto:${value}`}>{value}</a> : value;
}

// A name with a few facts, for the lists of companies and cookies. Reads well on phones too,
// where a table would be too wide.
export function FactList({ items }: { items: { name: ReactNode; text: ReactNode }[] }) {
  return (
    <dl className="mt-4 divide-y border-y">
      {items.map((item, index) => (
        <div key={index} className="gap-6 py-4 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)]">
          <dt className="font-medium break-words">{item.name}</dt>
          <dd className="mt-1 sm:mt-0">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}
