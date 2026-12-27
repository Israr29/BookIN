// Lets other parts of the site talk to the trip helper.
//
// The search bar on the homepage hands it a sentence. It then opens its window and answers
// there.
type Listener = (question: string) => void;

const listeners = new Set<Listener>();

export function askTripHelper(question: string) {
  listeners.forEach((listener) => listener(question));
}

export function watchQuestions(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// The map on the search page needs the corner where the helper says hello, so it asks the
// helper to put those messages away.
const greetingListeners = new Set<() => void>();

export function closeGreeting() {
  greetingListeners.forEach((listener) => listener());
}

export function watchCloseGreeting(listener: () => void) {
  greetingListeners.add(listener);
  return () => {
    greetingListeners.delete(listener);
  };
}
