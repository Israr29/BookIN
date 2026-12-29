import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { Suspense } from "react";

import { AccountProvider } from "@/components/account-provider";
import { BottomNav } from "@/components/bottom-nav";
import { Intro } from "@/components/intro";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SkipLink } from "@/components/skip-link";
import { TripHelper } from "@/components/trip-helper";
import { VisitCounter } from "@/components/visit-counter";
import { Welcome } from "@/components/welcome";

import { getAccount } from "@/lib/account";
import { introScript } from "@/lib/intro";
import { isHttps, siteUrl } from "@/lib/supabase";

import "./globals.css";

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Each page adds its own title and description. app/opengraph-image.jpg is the picture that
// chat apps show when someone shares a link.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BookIN | Homes and hotels for your next trip",
  description: "Find cabins, villas, apartments and hotels, see what is free on your dates and try out a booking. A learning project with sample places and test payments.",
  openGraph: { siteName: "BookIN", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  // Prove to Google Search Console that this site is ours. They are no secret.
  verification: {
    google: ["aIG5SbqgguQpX2WoYsE8dkrYumYUYAHEksf8_PJ2eqo", "qKC1DK65X9rCFnEVb_589tp68fenoh2mmzqIm34pp0o"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // introScript adds data-intro to <html> before React starts, so React may not complain.
    <html lang="en" className={`${figtree.variable} h-full antialiased`} suppressHydrationWarning>
      {/* Browser extensions such as Grammarly add their own attributes to <body>.
          This stops React from warning about them. It only covers <body> itself. */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <SkipLink />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <Intro />
        {/* No "await" here: the page shows at once and the account follows. */}
        <AccountProvider account={getAccount()}>
          <SiteHeader />
          <span id="content" tabIndex={-1} className="outline-none" />
          {children}
          <SiteFooter />
          <Suspense>
            <TripHelper />
            <BottomNav />
          </Suspense>
          <Suspense>
            <Welcome />
          </Suspense>
        </AccountProvider>
        {/* Only online, so your own work on this computer isn't counted. */}
        {isHttps && (
          <Suspense>
            <VisitCounter />
          </Suspense>
        )}
      </body>
    </html>
  );
}
