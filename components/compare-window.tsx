"use client";

import { Check, Star, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";

import { useAccount } from "@/components/account-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { firstAmenities, getAmenityRows, getAskedFacts, type ComparedPlace, type PickedPlace, type Verdict } from "@/lib/compare";
import { askWhichFits, loadComparison } from "@/lib/compare-actions";
import { money } from "@/lib/listings";
import { cn } from "@/lib/utils";
import { maxSentence } from "@/lib/wishes";

type Props = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  picked: PickedPlace[];
  onRemove: (id: string) => void;
  trip: string; // the dates and guests of the search
};

// 2 or 3 places next to each other. The guest writes what matters, and the AI picks.
export function CompareWindow({ isOpen, onOpenChange, picked, onRemove, trip }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        // Not the text field: on phones the keyboard would cover the places right away.
        initialFocus={title}
        overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-none"
        className="no-scrollbar block h-dvh max-w-none overflow-y-auto overscroll-contain rounded-none bg-background p-0 text-base sm:max-w-none md:h-auto md:max-h-[calc(100dvh-2rem)] md:w-[min(72rem,calc(100vw-3rem))] md:rounded-3xl"
      >
        <DialogTitle ref={title} tabIndex={-1} className="px-5 pt-5 pr-16 text-2xl font-semibold tracking-[-0.03em] outline-none md:px-9 md:pt-8 md:text-3xl">
          Which one fits you?
        </DialogTitle>
        <DialogDescription className="sr-only">Places side by side.</DialogDescription>
        <Comparison picked={picked} onRemove={onRemove} trip={trip} />
      </DialogContent>
    </Dialog>
  );
}

// Only there while the window is open, so every time starts fresh.
function Comparison({ picked, onRemove, trip }: Pick<Props, "picked" | "onRemove" | "trip">) {
  const [loaded, setLoaded] = useState<ComparedPlace[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [wish, setWish] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [problem, setProblem] = useState("");
  const [showsAll, setShowsAll] = useState(false); // every amenity
  const [isAsking, startAsking] = useTransition();
  const { hasAI } = useAccount();

  const ids = picked.map((place) => place.id);
  const firstIds = useRef(ids); // places can only be taken away in here
  useEffect(() => {
    let isGone = false;
    loadComparison(firstIds.current, trip)
      .then((places) => {
        if (isGone) return;
        setLoaded(places);
        setHasFailed(places.length === 0);
      })
      .catch(() => !isGone && setHasFailed(true));
    return () => {
      isGone = true;
    };
  }, [trip]);

  function ask() {
    startAsking(async () => {
      setProblem("");
      setVerdict(null);
      const answer = await askWhichFits(ids, trip, wish).catch(() => ({ problem: "No connection. Please try again.", verdict: undefined }));
      setVerdict(answer.verdict ?? null);
      setProblem(answer.problem ?? "");
    });
  }

  function remove(id: string) {
    setVerdict(null); // it was about all of them
    onRemove(id);
  }

  const places = loaded?.filter((place) => ids.includes(place.id)) ?? [];
  const best = verdict ? ids.indexOf(verdict.bestId) : -1;
  const amenityRows = getAmenityRows(places, verdict?.wanted);
  // Never hides an amenity that the guest asked for.
  const firstRows = Math.max(firstAmenities, amenityRows.filter((row) => row.isWanted).length);
  const shownRows = showsAll ? amenityRows : amenityRows.slice(0, firstRows);
  const hasDates = places.some((place) => place.nights > 0);

  return (
    <div className="px-5 pb-8 md:px-9 md:pb-9">
      {hasAI && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (wish.trim() && !isAsking) ask();
          }}
          className="mt-4 flex items-center gap-2 rounded-2xl border-[1.5px] border-input py-1.5 pr-1.5 pl-4 focus-within:border-foreground md:mt-5"
        >
          <input
            value={wish}
            onChange={(event) => setWish(event.target.value)}
            maxLength={maxSentence}
            aria-label="Who is coming, and what do you need?"
            placeholder="4 friends and a dog, with a fireplace"
            enterKeyHint="send"
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" disabled={!wish.trim() || isAsking} className="h-10 cursor-pointer rounded-xl px-4 text-[0.9375rem]">
            {isAsking ? "Thinking" : "Ask AI"}
          </Button>
        </form>
      )}
      <div role="status" className="text-sm">
        {problem && <p className="mt-3">{problem}</p>}
        {isAsking && <span className="sr-only">The AI is comparing the places</span>}
        {verdict && best < 0 && <p className="mt-3">None of these has room for everyone. Close this window and pick other places.</p>}
        {verdict && best >= 0 && (
          <span className="sr-only">
            Best fit: {picked[best].name}. {verdict.notes[verdict.bestId]}
          </span>
        )}
      </div>

      {/* On phones the AI's texts need the full width, so they stand above the table, with the
          best one first. */}
      {(isAsking || verdict) && (
        <ul className="mt-4 space-y-3 md:hidden">
          {[...picked].sort((a, b) => Number(b.id === verdict?.bestId) - Number(a.id === verdict?.bestId)).map((place) => (
            <li key={place.id} className={cn("rounded-2xl border p-3.5", place.id === verdict?.bestId && "border-2 border-primary")}>
              <p className="font-semibold">
                {place.name}
                {place.id === verdict?.bestId && <span className="text-primary">, your best fit</span>}
              </p>
              <Note text={verdict?.notes[place.id]} />
              <AskedFacts place={places.find((item) => item.id === place.id)} verdict={verdict} />
            </li>
          ))}
        </ul>
      )}

      <div
        role="table"
        aria-label="Places side by side"
        className="relative mt-6 [--columns:repeat(var(--places),minmax(0,1fr))] md:[--columns:8.5rem_repeat(var(--places),minmax(0,1fr))]"
        style={{ "--places": picked.length } as CSSProperties}
      >
        {best >= 0 && (
          <div aria-hidden className="pointer-events-none absolute -inset-y-3 inset-x-0 hidden grid-cols-(--columns) md:grid">
            <div
              style={{ gridColumn: best + 2 }}
              className="rounded-3xl border-[3px] border-primary duration-500 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95"
            />
          </div>
        )}

        <div role="row" className="grid grid-cols-(--columns) gap-x-2.5 md:gap-x-0 md:pb-3">
          <span role="columnheader" className="max-md:hidden">
            <span className="sr-only">What you compare</span>
          </span>
          {picked.map((place, index) => (
            <div key={place.id} role="columnheader" className="relative md:px-4">
              <div className={cn("relative aspect-4/3 overflow-hidden rounded-2xl bg-muted md:aspect-16/9", index === best && "max-md:ring-3 max-md:ring-primary")}>
                <Image src={place.photoUrl} alt={place.photoAlt} fill sizes="(min-width: 768px) 20rem, 33vw" className="object-cover" />
              </div>
              {picked.length > 2 && (
                <button
                  type="button"
                  onClick={() => remove(place.id)}
                  aria-label={`Remove ${place.name}`}
                  className="absolute top-1.5 right-1.5 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/90 outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 md:right-6"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
              <p className="mt-2.5 text-[0.9375rem] leading-tight font-semibold md:text-lg">{place.name}</p>
            </div>
          ))}
        </div>

        {(isAsking || verdict) && (
          <Row label="The AI says" className="items-start max-md:hidden">
            {picked.map((place, index) => (
              <Cell key={place.id} className="md:text-[0.9375rem]">
                {index === best && <span className="font-semibold">Your best fit. </span>}
                <Note text={verdict?.notes[place.id]} />
                <AskedFacts place={places.find((item) => item.id === place.id)} verdict={verdict} />
              </Cell>
            ))}
          </Row>
        )}

        {hasFailed ? (
          <p className="mt-6">The details can&apos;t load right now. Please close this window and try again.</p>
        ) : !loaded ? (
          <div role="status" aria-label="Loading the details" className="mt-4 space-y-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-9 rounded-lg bg-muted motion-safe:animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <TextRow label="Price a night" places={places} show={(place) => money(place.perNight)} />
            {hasDates && (
              <>
                <TextRow
                  label={places[0].nights === 1 ? "1 night in total" : `${places[0].nights} nights in total`}
                  places={places}
                  show={(place) => money(place.total)}
                />
                <TextRow label="Your dates" places={places} show={(place) => (place.isFree ? "Free" : "Not free")} />
              </>
            )}
            <TextRow
              label="Rating"
              places={places}
              show={(place) => (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-[0.75em] fill-current" aria-hidden />
                  {place.rating.toFixed(2)}
                </span>
              )}
            />
            <TextRow label="Guests" places={places} show={(place) => (place.guests === 1 ? "1 guest" : `Up to ${place.guests}`)} />
            <TextRow label="Beds" places={places} show={(place) => place.beds} />
            {shownRows.map((row) => (
              <Row key={row.name} label={row.name} isStrong={row.isWanted}>
                {places.map((place, index) => (
                  <Cell key={place.id}>
                    {row.has[index] ? (
                      <Check className="size-5 text-primary" strokeWidth={2.5} role="img" aria-label="Yes" />
                    ) : (
                      <span className="text-muted-foreground">Not listed</span>
                    )}
                  </Cell>
                ))}
              </Row>
            ))}
            {amenityRows.length > firstRows && (
              <div role="row">
                <div role="cell" aria-colspan={picked.length + 1} className="mt-3 border-t pt-3 pb-1 md:mt-0">
                  <button
                    type="button"
                    aria-expanded={showsAll}
                    onClick={() => setShowsAll(!showsAll)}
                    className="cursor-pointer rounded-md text-[0.9375rem] font-medium underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {showsAll ? "Show fewer amenities" : `Show all ${amenityRows.length} amenities`}
                  </button>
                  {!showsAll && <span className="ml-2.5 text-sm text-muted-foreground">{firstRows} of {amenityRows.length} shown</span>}
                </div>
              </div>
            )}
            <Row label="">
              {places.map((place, index) => (
                <Cell key={place.id} className="pt-1">
                  <Link
                    href={place.url}
                    className={buttonVariants({
                      variant: index === best ? "default" : "secondary",
                      className: "h-10 w-full rounded-xl px-2 text-[0.9375rem]",
                    })}
                  >
                    See<span className="max-md:sr-only"> this place</span>
                    <span className="sr-only">: {place.name}</span>
                  </Link>
                </Cell>
              ))}
            </Row>
          </>
        )}
      </div>
    </div>
  );
}

// Grey lines until the AI has answered.
function Note({ text }: { text?: string }) {
  if (text) return <span className="leading-snug motion-safe:animate-in motion-safe:fade-in-0">{text}</span>;
  return (
    <span aria-hidden className="mt-1.5 block space-y-2 motion-safe:animate-pulse">
      <span className="block h-3 rounded-full bg-muted" />
      <span className="block h-3 w-2/3 rounded-full bg-muted" />
    </span>
  );
}

// The facts that the guest asked for, such as the price. They come from our data, not from the AI.
function AskedFacts({ place, verdict }: { place?: ComparedPlace; verdict: Verdict | null }) {
  const facts = place && verdict ? getAskedFacts(place, verdict.asked) : [];
  if (facts.length === 0) return null;
  return <span className="mt-1.5 block font-medium">{facts.join(" · ")}</span>;
}

type RowProps = { label: string; isStrong?: boolean; className?: string; children: ReactNode };

function Row({ label, isStrong, className, children }: RowProps) {
  return (
    <div
      role="row"
      className={cn(
        "mt-3 grid grid-cols-(--columns) items-center gap-x-2.5 border-t pt-2.5 md:mt-0 md:min-h-11.5 md:gap-x-0 md:py-2.5",
        className,
      )}
    >
      <span
        role="rowheader"
        className={cn("text-sm text-muted-foreground max-md:col-span-full max-md:mb-0.5 md:text-[0.9375rem]", isStrong && "font-semibold text-foreground")}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function Cell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="cell" className={cn("min-w-0 text-[0.9375rem] leading-snug md:px-4 md:text-base", className)}>
      {children}
    </div>
  );
}

type TextRowProps = { label: string; places: ComparedPlace[]; show: (place: ComparedPlace) => ReactNode };

function TextRow({ label, places, show }: TextRowProps) {
  return (
    <Row label={label}>
      {places.map((place) => (
        <Cell key={place.id}>{show(place)}</Cell>
      ))}
    </Row>
  );
}
