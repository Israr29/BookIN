import type { HelperReply } from "@/lib/helper-actions";

// The guest's chats with the trip helper. They stay in this browser only, so they are
// still there after a refresh, and our database never gets them.

export type Message = { id: number; guest: string } | { id: number; reply: HelperReply };
export type Chat = { id: string; updatedAt: number; messages: Message[] };

// Change the number when the shape of a message changes. Older chats are then ignored.
const key = "bookin-chats-1";
const maxChats = 10;
const none: Chat[] = [];

const listeners = new Set<() => void>();
let chats: Chat[] | undefined; // newest first

export function getChats() {
  if (!chats) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      chats = Array.isArray(saved) ? saved : none;
    } catch {
      chats = none; // the storage is blocked or broken
    }
  }
  return chats;
}

export const getNoChats = () => none;

export function watchChats(listener: () => void) {
  // Another tab changed the chats, so read them again.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    chats = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function save(next: Chat[]) {
  chats = next.slice(0, maxChats);
  try {
    localStorage.setItem(key, JSON.stringify(chats));
  } catch {
    // Then the chats only last until the page closes.
  }
  listeners.forEach((listener) => listener());
}

// Adds a message, and starts the chat when it is the first one.
export function addMessage(chatId: string, message: { guest: string } | { reply: HelperReply }) {
  const old = getChats().find((chat) => chat.id === chatId);
  const messages = [...(old?.messages ?? []), { ...message, id: old?.messages.length ?? 0 }];
  save([{ id: chatId, updatedAt: Date.now(), messages }, ...getChats().filter((chat) => chat !== old)]);
}

export function changeReply(chatId: string, messageId: number, reply: HelperReply) {
  save(
    getChats().map((chat) =>
      chat.id === chatId
        ? { ...chat, messages: chat.messages.map((item) => (item.id === messageId ? { id: messageId, reply } : item)) }
        : chat,
    ),
  );
}

export function deleteChat(chatId: string) {
  save(getChats().filter((chat) => chat.id !== chatId));
}

// The first thing the guest wrote is the chat's title.
export function getTitle(chat: Chat) {
  const first = chat.messages.find((message) => "guest" in message);
  return first && "guest" in first ? first.guest : "Chat";
}

export function getLastText(chat: Chat) {
  const last = chat.messages.at(-1);
  if (!last) return "";
  return "guest" in last ? `You: ${last.guest}` : last.reply.text;
}

// "now", "5m", "3h" or "24d".
export function formatAge(time: number, now: number) {
  const minutes = Math.floor((now - time) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / (60 * 24))}d`;
}
