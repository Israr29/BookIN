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
