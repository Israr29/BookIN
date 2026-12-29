"use client";

import { House, MessageSquareText, X, type LucideIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, useTransition } from "react";

import { useAccount } from "@/components/account-provider";
import { HelperChat } from "@/components/helper-chat";
import { HelperHome, HelperMessages } from "@/components/helper-home";
import { HelperLogo } from "@/components/helper-logo";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { askHelper, getMoreMatches, searchWithout, type ChatSoFar, type HelperReply } from "@/lib/helper-actions";
import { addMessage, changeReply, deleteAllChats, deleteChat, getChats, getNoChats, watchChats, type Message } from "@/lib/helper-chats";
import { playMessageSound } from "@/lib/message-sound";
import { isIntroOn, watchIntro } from "@/lib/intro";
import { watchCloseGreeting, watchQuestions } from "@/lib/ask-helper";
import { cn } from "@/lib/utils";
import { isWelcomeOpen, watchWelcome } from "@/lib/welcome";

// The messages that pop up above the button, and how long after the page opens.
const greetings = [
  { after: 1500, text: "Hi! I'm BookIN's AI trip helper. Need help planning your trip?" },
  { after: 3200, text: "Tell me where, when and who is coming. I'll find homes and hotels that fit." },
  { after: 4900, text: "You can also ask me about booking, paying or cancelling." },
];

type Screen = "home" | "messages" | "chat";

// The messages would cover the homepage's own search bar, unless the screen is wide. There
// they wait until the visitor scrolls past it.
function useIsInTheWay(pathname: string) {
  const [isInTheWay, setIsInTheWay] = useState(pathname === "/");
  useEffect(() => {
    const search = document.getElementById("home-search");
    const isWide = matchMedia("(min-width: 84rem)");
    let isVisible = Boolean(search);
    const update = () => setIsInTheWay(isVisible && !isWide.matches);
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        update();
      },
      { rootMargin: "-100px 0px 0px" }, // behind the header it doesn't count
    );
    if (search) observer.observe(search);
    else update();
    isWide.addEventListener("change", update);
    return () => {
      observer.disconnect();
      isWide.removeEventListener("change", update);
    };
  }, [pathname]);
  return isInTheWay;
}

// The button at the bottom of the screen and the window it opens: a home screen, the
// list of chats, and one chat. It lives in the layout, so everything is still there
// after a guest looks at a home.
export function TripHelper() {
  const { hasAI, owner } = useAccount();
  useOwnerInOtherTabs(owner);
  // "key" starts again with an empty window when someone else logs in.
  return hasAI ? <HelperWindow key={owner} owner={owner} /> : null;
}

const ownerKey = "bookin-owner";

// Someone logged in or out in this tab. The other tabs hear it and load the new account, so
// they don't keep showing the chats of the one before.
function useOwnerInOtherTabs(owner: string) {
  const router = useRouter();
  const last = useRef(owner);
  useEffect(() => {
    if (last.current !== owner) {
      last.current = owner;
      try {
        localStorage.setItem(ownerKey, owner);
      } catch {
        // The storage is blocked. Then other tabs change at their next refresh.
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === ownerKey && event.newValue !== owner) router.refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [owner, router]);
}

// Only on pages where people look around. On a home or hotel the messages would cover the
// price and the dates, and nothing should come in front of a payment or a form.
const greetingPages = ["/", "/homes", "/hotels", "/search"];

function HelperWindow({ owner }: { owner: string }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [screen, setScreen] = useState<Screen>("home");
  const [backTo, setBackTo] = useState<Screen>("home"); // where a chat was opened from
  const [chatId, setChatId] = useState("");
  const [now, setNow] = useState(0); // for "5m" and "3h" in the lists
  const [greetingCount, setGreetingCount] = useState(0); // how many greetings are showing
  const [isBusy, startTransition] = useTransition();
  const chats = useSyncExternalStore(watchChats, () => getChats(owner), getNoChats);
  const messages = chats.find((chat) => chat.id === chatId)?.messages ?? [];

  // Says hello once when the website opens or refreshes, after the welcome card is
  // closed. Going from page to page doesn't repeat it.
  const isWelcome = useSyncExternalStore(watchWelcome, isWelcomeOpen, () => false);
  const isIntro = useSyncExternalStore(watchIntro, isIntroOn, () => false);
  const isWaiting = isWelcome || isIntro;
  const saidHello = useRef(false);
  const isInTheWay = useIsInTheWay(pathname);
  const canGreet = greetingPages.includes(pathname);
  if (!canGreet && greetingCount > 0) setGreetingCount(0);
  const isGreeting = greetingCount > 0 && !isWaiting && !isInTheWay;
  const greetingTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (isWaiting || !canGreet || saidHello.current) return;
    greetingTimers.current = greetings.map(({ after }, index) =>
      setTimeout(() => {
        saidHello.current = true;
        setGreetingCount(index + 1);
      }, after),
    );
    return () => greetingTimers.current.forEach(clearTimeout);
  }, [isWaiting, canGreet]);

  // Browsers don't allow sound before the first click or key press on a page. Then the
  // sound waits for that, as long as the greeting is still there.
  useEffect(() => {
    if (!isGreeting) return;
    const stop = new AbortController();
    playMessageSound().then((played) => {
      if (played || stop.signal.aborted) return;
      const retry = (event: Event) => {
        const isOnGreeting = event.target instanceof Element && event.target.closest("[data-greeting]");
        if (!isOnGreeting) playMessageSound();
        stop.abort();
      };
      window.addEventListener("pointerup", retry, { signal: stop.signal });
      window.addEventListener("keydown", retry, { signal: stop.signal });
    });
    return () => stop.abort();
  }, [isGreeting]);

  function endGreeting() {
    saidHello.current = true;
    greetingTimers.current.forEach(clearTimeout);
    setGreetingCount(0);
  }

  function changeOpen(open: boolean) {
    setIsOpen(open);
    setNow(Date.now());
    endGreeting();
  }

  function show(next: Screen) {
    setScreen(next);
    setNow(Date.now());
  }

  function openChat(id: string) {
    setBackTo(screen === "chat" ? "home" : screen);
    setChatId(id);
    show("chat");
  }

  // The chat is only saved once it has a message.
  function startChat(question?: string) {
    const id = crypto.randomUUID();
    openChat(id);
    if (question) send(id, [], question);
  }

  // Someone searched with a sentence on the homepage.
  const onQuestion = useEffectEvent((question: string) => {
    changeOpen(true);
    if (!isBusy) startChat(question);
  });
  useEffect(() => watchQuestions((question) => onQuestion(question)), []);

  const onCloseGreeting = useEffectEvent(endGreeting);
  useEffect(() => watchCloseGreeting(() => onCloseGreeting()), []);

  // Shows the guest's message, then the answer.
  function run(id: string, guest: string, getReply: () => Promise<HelperReply>) {
    if (isBusy) return;
    addMessage(owner, id, { guest });
    startTransition(async () => {
      try {
        addMessage(owner, id, { reply: await getReply() });
        playMessageSound();
      } catch {
        addMessage(owner, id, { reply: { ...noReply, text: "I couldn't reach BookIN. Check your internet and try again.", canRetry: true } });
      }
    });
  }

  function send(id: string, before: Message[], sentence: string) {
    run(id, sentence, () => askHelper(sentence, readChat(before)));
  }

  // The same message once more, without the answer that failed.
  function retry() {
    const index = messages.findLastIndex((message) => "guest" in message);
    const message = messages[index];
    if (message && "guest" in message) send(chatId, messages.slice(0, index), message.guest);
  }

  // Adds the next places to the list that is already there.
  function showMore(messageId: number, reply: HelperReply) {
    const { wishes, matches } = reply;
    if (!wishes || isBusy) return;
    startTransition(async () => {
      const next = await getMoreMatches(wishes, matches.length).catch(() => []);
      if (next.length) changeReply(owner, chatId, messageId, { ...reply, matches: [...matches, ...next] });
    });
  }

  // Checkout has no bar at the bottom on phones, and nothing should cover the pay button.
  const isCheckout = pathname.startsWith("/book/");
  // A home or hotel keeps its price bar at the bottom on tablets too (booking-bar.tsx).
  const isPlace = /^\/(homes|hotels)\/./.test(pathname);
  const lists = { chats, now, onOpen: openChat, onNew: startChat };

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      {/* The messages stand on top of the button in one stack, so they can never cover each other. */}
      <div
        className={cn(
          "pointer-events-none fixed right-5 z-30 flex w-[min(17rem,calc(100vw-2.5rem))] flex-col items-end gap-3 md:right-6",
          isPlace ? "lg:bottom-6" : "md:bottom-6",
          isCheckout
            ? "bottom-[calc(1.25rem+env(safe-area-inset-bottom))]"
            : "bottom-[calc(5.5rem+env(safe-area-inset-bottom))]",
        )}
      >
        <div role="status" className="w-full">
          {isGreeting && !isOpen && (
            <div data-greeting className="flex flex-col items-end gap-2 [@media(max-height:32rem)]:flex-row-reverse [@media(max-height:32rem)]:items-center">
              <button
                type="button"
                onClick={endGreeting}
                aria-label="Close these messages"
                className="pointer-events-auto flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border bg-background shadow-[0_2px_8px_rgba(0,0,0,0.14)] outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <X className="size-3.5" aria-hidden />
              </button>
              {/* A low screen, like a phone on its side, only has room for the newest one, with the X beside it. */}
              {greetings.slice(0, greetingCount).map(({ text }) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => changeOpen(true)}
                  className="pointer-events-auto w-full cursor-pointer rounded-xl border border-[#d5ebe7] bg-[#f4fbfa] px-3.5 py-2.5 text-left text-[0.8125rem] leading-snug shadow-[0_3px_12px_rgba(0,0,0,0.1)] transition-none outline-none duration-300 hover:bg-[#eaf7f5] focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 [@media(max-height:32rem)]:not-last:hidden"
                >
                  {text}
                </button>
              ))}
            </div>
          )}
        </div>

        <DialogTrigger
          aria-label="Open the trip helper"
          className={cn(
            "pointer-events-auto cursor-pointer rounded-full shadow-[0_3px_12px_rgba(0,0,0,0.18)] transition-transform duration-200 outline-none hover:scale-106 focus-visible:ring-4 focus-visible:ring-ring/50 motion-reduce:transition-none",
            // Very low phones have no room for both, and the search bar opens the same chat.
            isInTheWay && "max-md:[@media(max-height:41.5rem)]:hidden",
          )}
        >
          <HelperLogo className="size-12" />
        </DialogTrigger>
      </div>

      <DialogContent
        overlayClassName="bg-black/20 supports-backdrop-filter:backdrop-blur-none"
        // overflow-clip: only the messages scroll, so the bar with the X always stays in view.
        className={cn(
          "top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-clip rounded-none p-0 text-base sm:max-w-none md:top-auto md:right-6 md:bottom-6 md:left-auto md:h-[min(42rem,calc(100dvh-3rem))] md:w-[25rem] md:rounded-3xl",
          // The round X of the pop-up lies on the teal part of the home screen.
          screen === "home" && "[&>[data-slot=dialog-close]]:text-white [&>[data-slot=dialog-close]]:hover:bg-white/20",
        )}
      >
        {screen === "chat" ? (
          <HelperChat
            key={chatId}
            messages={messages}
            isBusy={isBusy}
            onBack={() => show(backTo)}
            onSend={(sentence) => send(chatId, messages, sentence)}
            onRetry={retry}
            onChange={(label, wishes) => run(chatId, label, () => searchWithout(wishes, label, readChat(messages).lines))}
            onMore={showMore}
            onOpenPlace={() => changeOpen(false)}
          />
        ) : (
          <>
            {screen === "home" ? <HelperHome {...lists} /> : <HelperMessages {...lists} onDelete={(id) => deleteChat(owner, id)} onDeleteAll={() => deleteAllChats(owner)} isGuest={owner === "guest"} />}
            <nav
              aria-label="Trip helper"
              className="flex border-t bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(0,0,0,0.04)]"
            >
              <Tab icon={House} label="Home" isActive={screen === "home"} onClick={() => show("home")} />
              <Tab icon={MessageSquareText} label="Messages" isActive={screen === "messages"} onClick={() => show("messages")} />
            </nav>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type TabProps = { icon: LucideIcon; label: string; isActive: boolean; onClick: () => void };

function Tab({ icon: Icon, label, isActive, onClick }: TabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-17 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-[0.8125rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
        isActive ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-[1.375rem]" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
      {label}
    </button>
  );
}

const noReply: HelperReply = { text: "", wishes: null, chips: [], matches: [], total: 0, ideas: [] };

// What the helper needs to know to follow the conversation.
function readChat(messages: Message[]): ChatSoFar {
  const replies = messages.flatMap((message) => ("reply" in message && message.reply.wishes ? [message.reply] : []));
  const last = replies.at(-1);
  return {
    lines: messages.slice(-8).map((message) =>
      "guest" in message ? { from: "guest", text: message.guest } : { from: "helper", text: message.reply.text },
    ),
    wishes: last?.wishes ?? null,
    shown: last?.matches.map((match) => match.id) ?? [],
  };
}
