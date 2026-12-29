"use client";

import { Search as SearchIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { AccountMenu } from "@/components/account-menu";
import { Logo } from "@/components/logo";
import { MobileSearch } from "@/components/mobile-search";
import { ProfileButton } from "@/components/profile-button";
import { SearchBar } from "@/components/search-bar";
import type { Destination } from "@/lib/listings";
import { formatDates, formatGuests, getSearchUrl, isListingPage, readSearch, type Search, type SearchType } from "@/lib/search";
import { cn } from "@/lib/utils";

const tabs: { type: SearchType; label: string; href: string; icon: string }[] = [
  { type: "all", label: "All", href: "/", icon: "/icons/globe.webp" },
  { type: "homes", label: "Homes", href: "/homes", icon: "/icons/house.webp" },
  { type: "hotels", label: "Hotels", href: "/hotels", icon: "/icons/reception-bell.webp" },
];

const headerHeight = 97;

type Props = { destinations: Destination[]; search: Search };

// Reads the current search from the page address and passes it to the header.
export function HeaderNavFromUrl({ destinations }: { destinations: Destination[] }) {
  const params = useSearchParams();
  return <HeaderNav destinations={destinations} search={readSearch((key) => params.get(key))} />;
}

export function HeaderNav({ destinations, search }: Props) {
  const pathname = usePathname();
  const pageTab = tabs.find((tab) => tab.href === pathname);
  const hasTabs = pageTab !== undefined;
  // The homepage has its own search bar in the page. The one up here only shows after
  // scrolling past it.
  const hasHero = pathname === "/";
  // On phones, a home or hotel starts with its photos instead of the header.
  const isListing = isListingPage(pathname);
  // Search results remember which tab the visitor searched from.
  const tab = pageTab ?? tabs.find((item) => item.type === search.type) ?? tabs[0];
  const [scrolled, setScrolled] = useState(false);
  const [opened, setOpened] = useState(false);
  // Only animate after the visitor does something, not while the page loads.
  const [animated, setAnimated] = useState(false);

  // The large search bar and the small button take each other's place. When the one with the
  // keyboard's focus goes away, the other one gets it. Otherwise the Tab key would start again
  // at the top of the page.
  const bar = useRef<HTMLDivElement>(null);
  const smallButton = useRef<HTMLButtonElement>(null);
  const givesFocusBack = useRef(false);

  // At the top of the page the search bar is large. After scrolling it
  // shrinks into a small button, and clicking that makes it large again.
  useEffect(() => {
    function update() {
      const ownSearch = hasHero && document.getElementById("home-search");
      setScrolled(ownSearch ? ownSearch.getBoundingClientRect().bottom < headerHeight : window.scrollY > 24);
    }
    function onScroll() {
      givesFocusBack.current = bar.current?.contains(document.activeElement) ?? false;
      update();
      setOpened(false);
      setAnimated(true);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hasHero]);

  const showsTabs = opened || (hasTabs && !scrolled);
  const showsBar = opened || (showsTabs && !hasHero);
  const searchKey = getSearchUrl(search);

  useEffect(() => {
    if (!showsTabs && givesFocusBack.current) smallButton.current?.focus({ preventScroll: true });
    givesFocusBack.current = false;
  }, [showsTabs]);

  return (
    <>
      {/* Keeps the page from jumping, because the header floats above it. */}
      <div className={cn("h-[153px]", hasTabs ? "md:h-[201px]" : "h-[89px] md:h-[97px]", hasHero && "md:h-24", isListing && "h-0")} />

      {opened && (
        <div className="fixed inset-0 z-30 hidden bg-black/25 md:block" onClick={() => setOpened(false)} />
      )}

      <header
        className={cn(
          "site-header fixed inset-x-0 top-0 z-40 border-b",
          hasHero && showsTabs && !opened ? "border-transparent bg-[#f3f1ec]" : "bg-linear-to-b from-background from-40% to-[#f8f8f8]",
          isListing && "hidden md:block",
        )}
      >
        <div
          className={cn(
            "hidden px-6 transition-[height] duration-250 ease-out motion-reduce:transition-none md:block lg:px-12",
            showsBar ? "h-[200px]" : "h-24",
          )}
        >
          <div className="grid h-24 grid-cols-[1fr_auto_1fr] items-center gap-4">
            <Link href="/" className="justify-self-start text-primary">
              <Logo className="h-8" />
            </Link>

            {showsTabs ? (
              <nav
                aria-label="Main"
                className={cn("flex items-center gap-8", animated && "tabs-return")}
              >
                {tabs.map((item) => {
                  const active = item === tab;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpened(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-16 items-center gap-2.5 text-sm",
                        active ? "font-medium" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Image
                        src={item.icon}
                        alt=""
                        width={48}
                        height={48}
                        className="size-12 transition-transform duration-200 group-hover:scale-108 motion-reduce:transition-none"
                      />
                      {item.label}
                      {active && (
                        <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-foreground" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            ) : (
              <button
                ref={smallButton}
                type="button"
                onClick={() => {
                  setOpened(true);
                  setAnimated(true);
                }}
                className={cn(
                  "flex h-12 cursor-pointer items-center rounded-full border bg-background pr-2 pl-4 text-sm font-medium shadow-[0_1px_4px_rgba(0,0,0,0.1)] transition-shadow outline-none hover:shadow-[0_2px_8px_rgba(0,0,0,0.18)] focus-visible:ring-3 focus-visible:ring-ring/50",
                  animated && "search-shrink",
                )}
              >
                <Image src={tab.icon} alt="" width={32} height={32} className="mr-2.5 size-8" />
                <span className="max-w-40 truncate">{search.where || "Anywhere"}</span>
                <span className="mx-4 h-6 w-px bg-border" />
                <span>{formatDates(search) || "Anytime"}</span>
                <span className="mx-4 h-6 w-px bg-border" />
                <span className="mr-4">{formatGuests(search) || "Add guests"}</span>
                <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <SearchIcon className="size-3.5" strokeWidth={3.5} aria-hidden />
                </span>
                <span className="sr-only">Change your search</span>
              </button>
            )}

            <div className="flex items-center gap-3 justify-self-end">
              <Suspense fallback={<span className="size-10 rounded-full bg-secondary" />}>
                <ProfileButton />
              </Suspense>
              <AccountMenu />
            </div>
          </div>

          {showsBar && (
            <div ref={bar} className={cn("pt-1.5 pb-8", animated && "search-grow")}>
              <SearchBar
                key={searchKey}
                initial={search}
                type={tab.type}
                destinations={destinations}
                startsOpen={opened}
                onDone={() => setOpened(false)}
                onEscape={() => {
                  givesFocusBack.current = true;
                  setOpened(false);
                }}
              />
            </div>
          )}
        </div>

        <div className="px-5 pt-4 pb-4 md:hidden">
          {hasHero && !scrolled ? (
            <Link href="/" className="flex h-14 items-center justify-center text-primary">
              <Logo className="h-8" />
            </Link>
          ) : (
            <MobileSearch initial={search} type={tab.type} destinations={destinations} />
          )}
          {hasTabs && (
            <nav aria-label="Main" className="mt-3 flex justify-center gap-2">
              {tabs.map((item) => {
                const active = item === tab;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-[51px] flex-1 items-center justify-center gap-1.5 rounded-full border bg-background text-sm",
                      active
                        ? "border-foreground font-medium"
                        : "text-muted-foreground shadow-[0_1px_4px_rgba(0,0,0,0.08)]",
                    )}
                  >
                    <Image src={item.icon} alt="" width={32} height={32} className="size-6 min-[360px]:size-8" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </header>
    </>
  );
}
