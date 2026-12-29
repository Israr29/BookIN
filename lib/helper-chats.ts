import type { HelperReply } from "@/lib/helper-actions";

// The guest's chats with the trip helper. They stay in this browser only, so they are
// still there after a refresh, and our database never gets them.
//
// "owner" comes from the account (lib/account.ts). Each account has its own chats, and people
// who aren't logged in share the ones of "guest". So nobody sees someone else's chats after
// logging in or out.

export type Message = { id: number; guest: string } | { id: number; reply: HelperReply };
export type Chat = { id: string; updatedAt: number; messages: Message[] };

// Change the number when the shape of a message changes. Older chats are then ignored.
const keyStart = "bookin-chats-2-";
const oldKey = "bookin-chats-1"; // didn't say whose chats they were, so we can't show them to anyone
const maxChats = 10;
const none: Chat[] = [];

const listeners = new Set<() => void>();
const saved = new Map<string, Chat[]>(); // the chats of each owner, newest first

export function getChats(owner: string) {
  let chats = saved.get(owner);
  if (!chats) {
    try {
      localStorage.removeItem(oldKey);
      const found = JSON.parse(localStorage.getItem(keyStart + owner) ?? "[]");
      chats = Array.isArray(found) ? found : none;
    } catch {
      chats = none; // the storage is blocked or broken
    }
    saved.set(owner, chats);
  }
  return chats;
}

export const getNoChats = () => none;

export function watchChats(listener: () => void) {
  // Another tab changed the chats, so read them again.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && !event.key.startsWith(keyStart)) return;
    saved.clear();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function save(owner: string, next: Chat[]) {
  const chats = next.slice(0, maxChats);
  saved.set(owner, chats);
  try {
    if (chats.length) localStorage.setItem(keyStart + owner, JSON.stringify(chats));
    else localStorage.removeItem(keyStart + owner);
  } catch {
    // Then the chats only last until the page closes.
  }
  listeners.forEach((listener) => listener());
}

// Adds a message, and starts the chat when it is the first one.
export function addMessage(owner: string, chatId: string, message: { guest: string } | { reply: HelperReply }) {
  const chats = getChats(owner);
  const old = chats.find((chat) => chat.id === chatId);
  if (!old && "reply" in message) return; // deleted while the helper was still writing
  const messages = [...(old?.messages ?? []), { ...message, id: old?.messages.length ?? 0 }];
  save(owner, [{ id: chatId, updatedAt: Date.now(), messages }, ...chats.filter((chat) => chat !== old)]);
}

export function changeReply(owner: string, chatId: string, messageId: number, reply: HelperReply) {
  save(
    owner,
    getChats(owner).map((chat) =>
      chat.id === chatId
        ? { ...chat, messages: chat.messages.map((item) => (item.id === messageId ? { id: messageId, reply } : item)) }
        : chat,
    ),
  );
}

export function deleteChat(owner: string, chatId: string) {
  save(owner, getChats(owner).filter((chat) => chat.id !== chatId));
}

export const deleteAllChats = (owner: string) => save(owner, []);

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
