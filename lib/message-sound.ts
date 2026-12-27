// The soft sound of a new message in the trip helper. Guests can turn it off, and
// their browser remembers that.

const mutedKey = "bookin-muted";
const listeners = new Set<() => void>();
let muted: boolean | undefined;
let sound: HTMLAudioElement | undefined;

export function isMuted() {
  if (muted === undefined) {
    try {
      muted = localStorage.getItem(mutedKey) === "yes";
    } catch {
      muted = false; // some browsers block this storage
    }
  }
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(mutedKey, value ? "yes" : "no");
  } catch {
    // Then it only counts until the page closes.
  }
  listeners.forEach((listener) => listener());
}

export function watchMuted(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// True when there is nothing left to do: it played, or the guest wants no sound.
export async function playMessageSound() {
  if (isMuted()) return true;
  try {
    sound ??= new Audio("/sounds/message.mp3");
    sound.volume = 0.5;
    sound.currentTime = 0;
    await sound.play();
    return true;
  } catch {
    return false; // the browser doesn't allow sound yet
  }
}
