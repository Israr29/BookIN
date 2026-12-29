"use client";

import { ArrowUp, ChevronLeft, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { HelperAnswer, pillClass } from "@/components/helper-answer";
import { HelperLogo } from "@/components/helper-logo";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { HelperReply } from "@/lib/helper-actions";
import type { Message } from "@/lib/helper-chats";
import { isMuted, setMuted, watchMuted } from "@/lib/message-sound";
import { maxSentence, type Wishes } from "@/lib/wishes";

const examples = ["Quiet cabin for 4 under $200", "2 guests and a baby, best hotels at a reasonable price", "Villa with a pool in Karachi"];
const iconButton =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50";

type Props = {
  messages: Message[];
  isBusy: boolean;
  onBack: () => void;
  onSend: (sentence: string) => void;
  onRetry: () => void; // sends the last message again
  onChange: (label: string, wishes: Wishes) => void;
  onMore: (messageId: number, reply: HelperReply) => void;
  onOpenPlace: () => void;
};

// One conversation with the trip helper.
export function HelperChat({ messages, isBusy, onBack, onSend, onRetry, onChange, onMore, onOpenPlace }: Props) {
  const [text, setText] = useState("");
  const muted = useSyncExternalStore(watchMuted, isMuted, () => false);
  const newest = useRef<HTMLLIElement>(null);

  // Scroll to the guest's newest message, so its answer starts at the top.
  const newestGuest = messages.findLastIndex((message) => "guest" in message);
  useEffect(() => {
    newest.current?.scrollIntoView({ block: "start" });
  }, [messages.length, isBusy]);

  // The newest search. It stays usable when a guest asks a question in between.
  const lastSearch = messages.findLast((message) => "reply" in message && message.reply.wishes);

  function send(sentence: string) {
    if (isBusy || !sentence.trim()) return;
    setText("");
    onSend(sentence.trim());
  }

  return (
    <>
      <div className="flex items-center gap-2.5 border-b py-3.5 pr-14 pl-2.5">
        <button type="button" onClick={onBack} aria-label="Back" className={iconButton}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <HelperLogo className="size-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-base leading-tight font-semibold">Trip helper</DialogTitle>
          <DialogDescription className="mt-0.5 text-[0.8125rem]">BookIN&apos;s AI assistant</DialogDescription>
        </div>
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          className={iconButton}
        >
          {muted ? (
            <VolumeX className="size-5" strokeWidth={1.75} aria-hidden />
          ) : (
            <Volume2 className="size-5" strokeWidth={1.75} aria-hidden />
          )}
        </button>
      </div>

      <ul
        aria-live="polite"
        className="no-scrollbar relative flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[#f6f9f8] px-4 py-5 text-[0.9375rem] leading-normal"
      >
        {messages.length === 0 && (
          <li>
            <p className={helperBubble}>Hi! Where do you want to go? Write it your own way, for example:</p>
            <div className="mt-3 flex flex-col items-start gap-2">
              {examples.map((example) => (
                <button key={example} type="button" disabled={isBusy} onClick={() => send(example)} className={pillClass}>
                  {example}
                </button>
              ))}
            </div>
          </li>
        )}
        {messages.map((message, index) =>
          "guest" in message ? (
            <li key={message.id} ref={index === newestGuest ? newest : undefined} className="flex scroll-mt-5 justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 break-words whitespace-pre-wrap text-primary-foreground">
                {message.guest}
              </p>
            </li>
          ) : (
            <li key={message.id} className={helperBubble}>
              <HelperAnswer
                reply={message.reply}
                isLast={message === lastSearch}
                isBusy={isBusy}
                onChange={onChange}
                onMore={() => onMore(message.id, message.reply)}
                onOpenPlace={onOpenPlace}
              />
              {message.reply.canRetry && !isBusy && index === messages.length - 1 && (
                <button type="button" onClick={onRetry} className={`${pillClass} mt-3 font-medium`}>
                  Try again
                </button>
              )}
            </li>
          ),
        )}
        {isBusy && newestGuest === messages.length - 1 && (
          <li className={helperBubble}>
            <SlowNote />
            <span className="flex h-5 items-center gap-1.5" aria-hidden>
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  style={{ animationDelay: `${delay}ms` }}
                  className="size-2 rounded-full bg-[#7fcfc4] motion-safe:animate-bounce"
                />
              ))}
            </span>
          </li>
        )}
      </ul>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(text);
        }}
        className="border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
      >
        <div className="flex items-end gap-2 rounded-3xl border border-input py-1 pr-1 pl-4 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
          <textarea
            autoFocus
            value={text}
            rows={1}
            maxLength={maxSentence}
            aria-label="Your message"
            placeholder="Write a message"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends and Shift+Enter starts a new line. While someone picks a
              // letter in a Chinese or Japanese keyboard, Enter belongs to the keyboard.
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            className="field-sizing-content max-h-28 min-w-0 flex-1 resize-none py-2 text-base leading-6 outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            disabled={isBusy || !text.trim()}
            aria-label="Send"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:bg-border"
          >
            <ArrowUp className="size-5" aria-hidden />
          </button>
        </div>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          Google&apos;s AI reads your message, so leave out personal details. It can make mistakes.
        </p>
      </form>
    </>
  );
}

// Tells a waiting guest that something still happens.
function SlowNote() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timers = [4, 11].map((second) => setTimeout(() => setSeconds(second), second * 1000));
    return () => timers.forEach(clearTimeout);
  }, []);
  if (!seconds) return <span className="sr-only">One moment…</span>;
  return <span className="mb-1.5 block">{seconds < 11 ? "Still looking…" : "The AI is slow right now. A few more seconds…"}</span>;
}

const helperBubble =
  "w-fit max-w-full rounded-2xl rounded-bl-md bg-background px-4 py-3 shadow-[0_1px_6px_rgba(0,0,0,0.07)]";
