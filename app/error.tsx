"use client";

import { Button } from "@/components/ui/button";

// What visitors see when a page breaks, for example when the database is away.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">This page didn&apos;t load</h1>
      <p className="mt-3 mb-8 text-muted-foreground">Something went wrong on our side. Please try again in a moment.</p>
      <Button size="xl" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
