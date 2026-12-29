"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ListingLink } from "@/components/listing-link";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { isIntroOn, watchIntro } from "@/lib/intro";
import { isChristmas, isWelcomeDue, isWelcomeOpen, isWinter, rememberWelcome, setWelcomeOpen, watchWelcome } from "@/lib/welcome";

type Props = { cabinId: string; cabinUrl: string; details: string };

const pages = ["/", "/homes", "/hotels", "/search"]; // never in front of checkout or a trip
const delay = 900; // the page itself shows first

// The poster that opens with the website. Until Christmas a sparkler writes Merry Christmas.
export function WelcomeCard(props: Props) {
  const pathname = usePathname();
  const card = useRef<HTMLDivElement>(null);
  const isOpen = useSyncExternalStore(watchWelcome, isWelcomeOpen, () => false);

  useEffect(() => {
    if (!pages.includes(pathname) || !isWelcomeDue()) return;
    let timer: ReturnType<typeof setTimeout>;
    const stop = new AbortController();
    const open = () => {
      stop.abort();
      new window.Image().src = getPoster(); // so the picture is there when the card opens
      timer = setTimeout(() => {
        // Never on top of another window, such as the login or the trip helper.
        if (!document.querySelector("[role=dialog][data-open]")) setWelcomeOpen(true);
      }, delay);
    };
    const wait = () => {
      // On a phone the card covers almost everything, so the page itself comes first and the
      // card opens once the visitor starts to scroll. Google's speed test also counts a card
      // that opens by itself as a page that is still loading.
      if (!matchMedia("(max-width: 767px)").matches) return open();
      window.addEventListener("scroll", () => window.scrollY > 40 && open(), { signal: stop.signal, passive: true });
    };
    // After the plane has landed, if there is one.
    const stopWatching = isIntroOn() ? watchIntro(wait) : undefined;
    if (!stopWatching) wait();
    return () => {
      clearTimeout(timer);
      stop.abort();
      stopWatching?.();
      if (isWelcomeOpen()) close(); // the visitor went to another page
    };
  }, [pathname]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent
        ref={card}
        initialFocus={card}
        overlayClassName="bg-black/60 duration-300 supports-backdrop-filter:backdrop-blur-none"
        className="flex h-[calc(var(--card)*1.25)] w-(--card) max-w-none flex-col justify-end gap-0 transition-none [--card:min(31rem,100vw-2rem,(100dvh-2rem)*0.8)] overflow-clip rounded-3xl bg-[#1b2440] p-0 text-base text-white shadow-[0_24px_80px_rgba(0,0,0,0.5)] ring-0 duration-300 data-open:slide-in-from-bottom-8 sm:max-w-none [&>[data-slot=dialog-close]]:top-3 [&>[data-slot=dialog-close]]:right-3 [&>[data-slot=dialog-close]]:bg-black/35 [&>[data-slot=dialog-close]]:text-white [&>[data-slot=dialog-close]]:hover:bg-black/60 [&>[data-slot=dialog-close]]:hover:text-white"
      >
        <Poster {...props} />
      </DialogContent>
    </Dialog>
  );
}

function close() {
  rememberWelcome();
  setWelcomeOpen(false);
}

const isChristmasNow = () => isChristmas(new Date());
const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const getPoster = () => `/welcome/${isChristmasNow() && isCalm() ? "christmas-still" : "christmas-cabin"}.webp`;

// Phones get a smaller video.
const getVideo = () => `/welcome/${isChristmasNow() ? "christmas" : "winter"}-cabin${innerWidth < 640 ? "-small" : ""}.mp4`;

// Only rendered while the card is open, so in the visitor's browser and never on the server.
function Poster({ cabinId, cabinUrl, details }: Props) {
  const [today] = useState(() => new Date());
  const [poster] = useState(getPoster);
  const [video] = useState(() => (isCalm() ? undefined : getVideo()));

  return (
    <>
      <video
        src={video}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden
        className="absolute inset-0 size-full object-cover"
      />
      {/* The layout follows the width of the card, not of the screen: a wide card has the button on the right, a narrow one below. */}
      <div className="@container relative w-full">
        <div className="flex flex-col gap-4 bg-linear-to-t from-[#0b1124] via-[#0b1124]/75 to-transparent px-5 pt-16 pb-5 @min-[30rem]:flex-row @min-[30rem]:items-end @min-[30rem]:justify-between @min-[30rem]:px-8 @min-[30rem]:pt-20 @min-[30rem]:pb-8">
          <div className="min-w-0">
            <DialogTitle className="text-[1.375rem] leading-tight font-semibold tracking-[-0.02em] @min-[30rem]:text-2xl">
              {isChristmas(today) && <span className="sr-only">Merry Christmas. </span>}
              {isWinter(today) ? "Wake up here this winter" : "Wake up here"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-white/85 @min-[30rem]:text-[0.9375rem]">{details}</DialogDescription>
          </div>
          <ListingLink
            id={cabinId}
            href={cabinUrl}
            onClick={close}
            className="shrink-0 rounded-full bg-white px-5 py-2.5 text-center text-sm font-semibold whitespace-nowrap text-foreground outline-none hover:bg-white/90 focus-visible:ring-4 focus-visible:ring-white/50 @min-[30rem]:text-[0.9375rem]"
          >
            See the cabin
          </ListingLink>
        </div>
      </div>
    </>
  );
}
