// Whether the welcome card is open. The trip helper's messages wait until it is closed.
let isOpen = false;
const listeners = new Set<() => void>();

export const isWelcomeOpen = () => isOpen;

export function setWelcomeOpen(open: boolean) {
  isOpen = open;
  listeners.forEach((listener) => listener());
}

export function watchWelcome(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Once someone has closed the card, it stays away for a week, also after a refresh and in
// other tabs.
const key = "bookin-welcome";
const quietTime = 7 * 24 * 60 * 60 * 1000;
let wasSeen = false; // for browsers that block the storage

export function rememberWelcome() {
  wasSeen = true;
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // The storage is blocked. Then the card can come back after a refresh.
  }
}

export function isWelcomeDue() {
  if (wasSeen) return false;
  try {
    const seenAt = Number(localStorage.getItem(key));
    const age = Date.now() - seenAt;
    return !(seenAt > 0 && age >= 0 && age < quietTime);
  } catch {
    return true;
  }
}

// The Christmas version shows from December 1 until December 26.
export const isChristmas = (day: Date) => day.getMonth() === 11 && day.getDate() <= 26;
export const isWinter = (day: Date) => [11, 0, 1].includes(day.getMonth());
