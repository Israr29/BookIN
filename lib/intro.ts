// The plane that flies in when someone opens the homepage (components/intro.tsx).
//
// data-intro on <html> says what is happening: "on" while the video plays, "landing" while
// the page zooms out, and nothing when there is no intro.

// Runs before the page is painted, so the homepage never flashes up before the plane.
// The intro plays once per visit: a visit ends when the tab is closed. If the rest of the
// page can't start, the intro goes away by itself.
export const introScript = `try {
  var root = document.documentElement;
  if (location.pathname === "/" && !location.hash && !sessionStorage.getItem("intro") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    sessionStorage.setItem("intro", "seen");
    root.dataset.intro = "on";
    setTimeout(function () { if (!root.dataset.introStarted) delete root.dataset.intro; }, 8000);
  }
} catch (error) {}`;

const listeners = new Set<() => void>();

export const isIntroOn = () => document.documentElement.dataset.intro !== undefined;

export function endIntro() {
  delete document.documentElement.dataset.intro;
  listeners.forEach((listener) => listener());
}

export function watchIntro(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
