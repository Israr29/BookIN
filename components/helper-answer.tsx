"use client";

import { Star, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { HelperReply, Match } from "@/lib/helper-actions";
import { money } from "@/lib/listings";
import { rememberPhoto } from "@/lib/opened-photo";
import { cn } from "@/lib/utils";
import type { Wishes } from "@/lib/wishes";

export const pillClass =
  "cursor-pointer rounded-full border bg-background px-3.5 py-2 text-left text-sm outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50";

// One answer of the trip helper: its text, the wishes it understood and the places it found.
type ReplyProps = {
  reply: HelperReply;
  isLast: boolean; // only the newest search can still be changed
  isBusy: boolean;
  onChange: (label: string, wishes: Wishes) => void;
  onMore: () => void;
  onOpenPlace: () => void;
};

export function HelperAnswer({ reply, isLast, isBusy, onChange, onMore, onOpenPlace }: ReplyProps) {
  const left = reply.total - reply.matches.length;
  return (
    <>
      <p className="whitespace-pre-line">{reply.text}</p>

      {isLast && reply.ideas.length === 0 && reply.chips.length > 0 && (
        <ul aria-label="Your wishes" className="mt-3 flex flex-wrap gap-2">
          {reply.chips.map((chip) => (
            <li key={chip.label} className="flex items-center rounded-full bg-accent pl-3 text-sm text-accent-foreground">
              {chip.label}
              <button
                type="button"
                disabled={isBusy}
                aria-label={`Remove ${chip.label}`}
                onClick={() => onChange(`Leave out: ${chip.label}`, chip.without)}
                className="ml-0.5 flex size-8 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <X className="size-3.5" strokeWidth={2.5} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {isLast && reply.ideas.length > 0 && (
        <div className="mt-3 flex flex-col items-start gap-2">
          {reply.ideas.map((idea) => (
            <button
              key={idea.label}
              type="button"
              disabled={isBusy}
              onClick={() => onChange(`Leave out: ${idea.label}`, idea.without)}
              className={pillClass}
            >
              Leave out: <span className="font-medium">{idea.label}</span>{" "}
              <span className="text-muted-foreground">
                ({idea.total} {idea.total === 1 ? "place" : "places"})
              </span>
            </button>
          ))}
        </div>
      )}

      {reply.matches.length > 0 && (
        <ul className="mt-4 space-y-4">
          {reply.matches.map((match) => (
            <li key={match.id}>
              <MatchCard match={match} onOpen={onOpenPlace} />
            </li>
          ))}
        </ul>
      )}
      {left > 0 && isLast && (
        <button type="button" disabled={isBusy} onClick={onMore} className={cn(pillClass, "mt-4 font-medium")}>
          Show {Math.min(left, 5)} more
        </button>
      )}
    </>
  );
}

function MatchCard({ match, onOpen }: { match: Match; onOpen: () => void }) {
  const { nights } = match;
  return (
    <Link
      href={match.url}
      onClick={(event) => {
        rememberPhoto(match.id, event.currentTarget.querySelector("img"));
        onOpen();
      }}
      className="group flex gap-3.5 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-muted">
        <Image src={match.photo.url} alt={match.photo.alt} fill sizes="96px" className="object-cover" />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[0.9375rem] font-medium group-hover:underline">{match.name}</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Star className="size-[0.7em] fill-current" aria-hidden />
            <span className="sr-only">Rated</span>
            {match.rating.toFixed(2)}
          </span>
        </span>
        <span className="block truncate text-muted-foreground">{match.title}</span>
        {match.room && <span className="block text-muted-foreground">{match.room}</span>}
        <span className="mt-0.5 block">
          <span className="font-medium">{money(match.perNight)}</span> a night
          {nights > 0 && ` · ${money(match.total)} for ${nights === 1 ? "1 night" : `${nights} nights`}`}
        </span>
        {match.cleaningFee > 0 && (
          <span className="block text-xs text-muted-foreground">
            {nights > 0 ? "Includes" : "Plus"} {money(match.cleaningFee)} cleaning
          </span>
        )}
        {match.quote && <span className="mt-1 line-clamp-2 text-muted-foreground">“{match.quote}”</span>}
      </span>
    </Link>
  );
}
