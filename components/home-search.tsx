"use client";

import { CalendarDays, Search as SearchIcon } from "lucide-react";
import { Suspense, use, useEffect, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account-provider";
import { HelperLogo } from "@/components/helper-logo";
import { MobileSearch } from "@/components/mobile-search";
import { SearchBar } from "@/components/search-bar";
import { askTripHelper } from "@/lib/ask-helper";
import type { Destination } from "@/lib/listings";
import { emptySearch } from "@/lib/search";
import { cn } from "@/lib/utils";
import { maxSentence } from "@/lib/wishes";

// Typed into the empty search bar one after the other, to show what guests can write.
const examples = [
  "A cabin by a lake with snow, for 2",
  "Hotel with a pool, 2 adults and a baby",
  "A quiet house in Karachi for 5 people",
  "Best places under $150 a night",
];

type Props = { destinations: Promise<Destination[]> };

// The search on the homepage. Guests fill in the place, dates and guests, or they write a
// sentence and the trip helper answers.
export function HomeSearch({ destinations }: Props) {
  const [isOwnWords, setIsOwnWords] = useState(false);

  const option = (icon: ReactNode, label: string, value: boolean) => (
    <button
      type="button"
      aria-pressed={isOwnWords === value}
      onClick={() => setIsOwnWords(value)}
      className={cn(
        "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-2 text-[0.8125rem] font-semibold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 min-[360px]:text-sm md:h-12 md:px-7 md:text-base",
        isOwnWords === value ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
      )}
    >
      {icon}
      {label}
    </button>
  );

  const choice = (
    <div role="group" aria-label="How do you want to search?" className="mx-auto mb-3 grid w-full max-w-sm grid-cols-2 rounded-full bg-background p-1 shadow-[0_3px_14px_rgba(80,70,50,0.16)] md:mb-3.5 md:w-fit md:max-w-none">
      {option(
        <CalendarDays className="size-4 shrink-0 max-[359px]:hidden md:size-[1.125rem]" aria-hidden />,
        "Dates and guests",
        false,
      )}
      {option(<HelperLogo className="size-5 shrink-0 max-[359px]:hidden md:size-6" />, "In your own words", true)}
    </div>
  );

  return (
    <div id="home-search" className="mx-auto mt-3 w-full max-w-[46rem] px-5 md:mt-4 md:px-0">
      {/* Visitors without the AI only have the normal search, so they need no choice. */}
      <Suspense fallback={choice}>
        <WithAI>{choice}</WithAI>
      </Suspense>
      {isOwnWords ? (
        <SentenceSearch />
      ) : (
        <Suspense fallback={<div className="h-14 rounded-full border bg-background md:h-[66px]" />}>
          <FormSearch destinations={destinations} />
        </Suspense>
      )}
    </div>
  );
}

function WithAI({ children }: { children: ReactNode }) {
  return useAccount().hasAI ? children : null;
}

function SentenceSearch() {
  const input = useRef<HTMLInputElement>(null);
  const [sentence, setSentence] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const example = useTypedExample(!sentence && !isFocused);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const question = sentence.trim();
        if (question) askTripHelper(question);
        else input.current?.focus();
      }}
      className="flex h-14 items-center rounded-full bg-background pr-1.5 pl-5 shadow-[0_6px_28px_rgba(80,70,50,0.2)] has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 md:h-[66px] md:pr-2 md:pl-7"
    >
      <input
        ref={input}
        value={sentence}
        onChange={(event) => setSentence(event.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        maxLength={maxSentence}
        autoComplete="off"
        enterKeyHint="search"
        aria-label="Describe the place you want"
        placeholder={example}
        className="h-full min-w-0 flex-1 truncate bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-lg"
      />
      <button
        type="submit"
        aria-label="Search"
        className="ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-[#0b5f58] focus-visible:ring-3 focus-visible:ring-ring/50 md:size-[3.125rem]"
      >
        <SearchIcon className="size-4 md:size-[1.125rem]" strokeWidth={3} aria-hidden />
      </button>
    </form>
  );
}

function FormSearch({ destinations }: Props) {
  const places = use(destinations);
  return (
    <>
      <div className="hidden md:block">
        <SearchBar initial={emptySearch} type="all" destinations={places} opensUp />
      </div>
      <div className="md:hidden">
        <MobileSearch initial={emptySearch} type="all" destinations={places} />
      </div>
    </>
  );
}

// Types an example letter by letter, waits, and goes on to the next one.
function useTypedExample(isRunning: boolean) {
  const [text, setText] = useState(examples[0]);

  useEffect(() => {
    if (!isRunning || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let example = 0;
    let letters = examples[0].length;
    let timer = setTimeout(type, 3000);

    function type() {
      if (letters === examples[example].length) {
        example = (example + 1) % examples.length;
        letters = 0;
      }
      letters += 1;
      setText(examples[example].slice(0, letters));
      timer = setTimeout(type, letters === examples[example].length ? 3000 : 45);
    }
    return () => {
      clearTimeout(timer);
      setText(examples[0]);
    };
  }, [isRunning]);

  return text;
}
