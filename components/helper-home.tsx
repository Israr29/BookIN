"use client";

import { ChevronRight, SendHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { HelperLogo } from "@/components/helper-logo";
import { Logo } from "@/components/logo";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatAge, getLastText, getTitle, type Chat } from "@/lib/helper-chats";
import { cn } from "@/lib/utils";

const questions = ["What is BookIN?", "How do I cancel a booking?", "Best hotels at a reasonable price", "Villa with a pool in Karachi"];

const cardClass = "rounded-2xl bg-background shadow-[0_2px_12px_rgba(0,0,0,0.08)]";
const rowClass =
  "flex w-full cursor-pointer items-center gap-3 rounded-2xl text-left outline-none hover:bg-secondary/70 focus-visible:ring-3 focus-visible:ring-ring/50";

type Props = {
  chats: Chat[]; // newest first
  now: number;
  onOpen: (chatId: string) => void;
  onNew: (question?: string) => void;
};

// The first screen of the trip helper.
export function HelperHome({ chats, now, onOpen, onNew }: Props) {
  const [recent, ...others] = chats;
  return (
    <div className="no-scrollbar relative flex-1 overflow-y-auto overscroll-contain bg-[#f6f9f8]">
      <div className="bg-linear-to-b from-[#138a7e] via-[#27aa9b] via-60% to-[#f6f9f8] px-5 pt-6 pb-24 text-white">
        <Logo className="h-6" />
        <DialogTitle className="mt-9 text-[1.75rem] leading-tight font-semibold tracking-[-0.01em]">
          Hey there,
          <br />
          how can I help?
        </DialogTitle>
        <DialogDescription className="sr-only">Start a chat with the trip helper or open an earlier one.</DialogDescription>
      </div>

      <div className="-mt-20 space-y-3 px-4 pb-5">
        {recent && (
          <section className={cardClass}>
            <h3 className="px-4 pt-4 text-sm font-semibold">Recent message</h3>
            <ChatRow chat={recent} now={now} onOpen={onOpen} />
          </section>
        )}

        <div className={cardClass}>
          <button type="button" onClick={() => onNew()} className={cn(rowClass, "p-4")}>
            <span className="flex-1">
              <span className="block text-[0.9375rem] font-semibold">{recent ? "Start a new chat" : "Chat with me"}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">Tell me about your trip in your own words</span>
            </span>
            <SendHorizontal className="size-5 text-primary" strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        {others.length > 0 && (
          <section>
            <h3 className="px-1 pt-2 pb-2.5 text-sm font-semibold">More conversations</h3>
            <ul className={cn(cardClass, "divide-y")}>
              {others.slice(0, 2).map((chat) => (
                <li key={chat.id}>
                  <button type="button" onClick={() => onOpen(chat.id)} className={cn(rowClass, "px-4 py-3.5")}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9375rem] font-medium">{getTitle(chat)}</span>
                      <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">
                        {formatAge(chat.updatedAt, now)} <span aria-hidden>·</span> {chat.messages.length}{" "}
                        {chat.messages.length === 1 ? "message" : "messages"}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="px-1 pt-2 pb-2.5 text-sm font-semibold">Popular questions</h3>
          <ul className={cn(cardClass, "divide-y")}>
            {questions.map((question) => (
              <li key={question}>
                <button type="button" onClick={() => onNew(question)} className={cn(rowClass, "px-4 py-3.5")}>
                  <span className="flex-1 text-[0.9375rem]">{question}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

type MessagesProps = Props & { onDelete: (chatId: string) => void; onDeleteAll: () => void; isGuest: boolean };

// The list of every chat.
export function HelperMessages({ chats, now, onOpen, onNew, onDelete, onDeleteAll, isGuest }: MessagesProps) {
  const [isAsking, setIsAsking] = useState(false); // "Delete all chats" asks once more
  return (
    <>
      <div className="border-b px-5 py-5">
        <DialogTitle className="text-center text-lg font-semibold">Messages</DialogTitle>
        <DialogDescription className="sr-only">Your chats with the trip helper.</DialogDescription>
      </div>
      <div className="no-scrollbar relative flex flex-1 flex-col overflow-y-auto overscroll-contain">
        {chats.length > 0 ? (
          <>
            <ul className="divide-y">
              {chats.map((chat) => (
                <li key={chat.id} className="flex items-center pr-3">
                  <ChatRow chat={chat} now={now} onOpen={onOpen} />
                  <button
                    type="button"
                    onClick={() => onDelete(chat.id)}
                    aria-label={`Delete the chat “${getTitle(chat)}”`}
                    className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-secondary hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <div className="space-y-2 px-5 py-4">
              <p className="text-xs text-muted-foreground">
                {isGuest
                  ? "These chats are only saved in this browser. Anyone who uses it without logging in can see them."
                  : "Your chats are only saved in this browser, and only show when you are logged in."}
              </p>
              <button
                type="button"
                onClick={() => (isAsking ? onDeleteAll() : setIsAsking(true))}
                onBlur={() => setIsAsking(false)}
                className={cn(
                  "-ml-2 cursor-pointer rounded-lg px-2 py-1.5 text-sm font-medium underline underline-offset-2 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50",
                  isAsking && "text-destructive",
                )}
              >
                {isAsking ? "Yes, delete all chats" : "Delete all chats"}
              </button>
            </div>
          </>
        ) : (
          <div className="m-auto px-8 text-center">
            <p className="font-semibold">No messages yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Your chats with the trip helper show up here.</p>
          </div>
        )}
      </div>
      <div className="flex justify-center px-5 pb-4">
        <button
          type="button"
          onClick={() => onNew()}
          className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-[0.9375rem] font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Start a new chat <SendHorizontal className="size-4" aria-hidden />
        </button>
      </div>
    </>
  );
}

function ChatRow({ chat, now, onOpen }: { chat: Chat } & Pick<Props, "now" | "onOpen">) {
  return (
    <button type="button" onClick={() => onOpen(chat.id)} className={cn(rowClass, "min-w-0 flex-1 px-4 py-3.5")}>
      <HelperLogo className="size-11 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-[0.9375rem] font-medium">{getTitle(chat)}</span>
          <span className="shrink-0 text-[0.8125rem] text-muted-foreground">{formatAge(chat.updatedAt, now)}</span>
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted-foreground">{getLastText(chat)}</span>
      </span>
    </button>
  );
}
