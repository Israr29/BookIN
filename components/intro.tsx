"use client";

import { useEffect, useEffectEvent, useRef } from "react";

import { endIntro, isIntroOn } from "@/lib/intro";

// Both videos end right in front of the second plane window. "window" is the height of that
// window's frame in the last picture, as a part of the height of the video.
const videos = {
  wide: { src: "/intro/plane-wide.mp4", width: 1280, height: 720, window: 1.02 },
  tall: { src: "/intro/plane-tall.mp4", width: 416, height: 900, window: 0.62 },
};

const longestWait = 3500; // a slow connection skips the intro
const longestStop = 1500; // so does one that stops halfway
const longestIntro = 9000; // whatever happens, the page is free again after this time
const fadeTime = 280;
const zoomTime = 1700;

// Soft at the start and at the end.
const ease = (part: number) => {
  const x = Math.min(Math.max(part, 0), 1);
  return x * x * x * (x * (6 * x - 15) + 10);
};

// A plane flies in and the camera goes up to one of its windows. Then the video makes room
// for the real windows of the homepage, which start just as large and zoom out to their
// places. lib/intro.ts decides if it plays.
export function Intro() {
  const video = useRef<HTMLVideoElement>(null);
  const film = useRef(videos.wide);
  const stopLanding = useRef<(() => void) | null>(null);
  const stopHolding = useRef<(() => void) | null>(null); // lets the page scroll again

  function finish() {
    if (!isIntroOn()) return;
    stopLanding.current?.();
    stopLanding.current = null;
    stopHolding.current?.();
    video.current?.pause();
    endIntro();
  }

  function land() {
    if (!video.current || stopLanding.current) return;
    // The page may have been scrolled before this script had loaded.
    window.scrollTo({ top: 0, behavior: "instant" });
    stopLanding.current = zoomOut(video.current, film.current, finish);
    if (!stopLanding.current) finish();
  }

  const onFinish = useEffectEvent(finish);
  useEffect(() => {
    const player = video.current;
    if (!player || !isIntroOn()) return;
    document.documentElement.dataset.introStarted = "yes";
    film.current = innerWidth < innerHeight ? videos.tall : videos.wide;
    player.src = film.current.src;
    // Some phones don't start videos by themselves, for example to save the battery.
    player.play().catch((error: Error) => error.name !== "AbortError" && onFinish());
    // Looks a few times a second if the video still moves. The page can't scroll until the
    // intro ends, so a video that hangs must never keep it.
    let lastTime = 0;
    let movedAt = performance.now();
    const watch = setInterval(() => {
      const now = performance.now();
      if (player.currentTime !== lastTime || stopLanding.current) {
        lastTime = player.currentTime;
        movedAt = now;
      } else if (now - movedAt > (lastTime === 0 ? longestWait : longestStop)) onFinish();
    }, 250);
    const timer = setTimeout(onFinish, longestIntro);

    const stop = new AbortController();
    stopHolding.current = () => stop.abort();
    const options = { signal: stop.signal, passive: false };
    const hold = (event: Event) => event.preventDefault();
    window.addEventListener("wheel", hold, options);
    window.addEventListener("touchmove", hold, options);
    window.addEventListener("resize", () => onFinish(), options);
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") onFinish();
      },
      options,
    );
    return () => {
      clearInterval(watch);
      clearTimeout(timer);
      stop.abort();
    };
  }, []);

  return (
    <div className="intro">
      <video
        ref={video}
        muted
        playsInline
        aria-hidden
        onEnded={land}
        onError={finish}
        className="size-full object-cover"
      />
      <button
        type="button"
        onClick={finish}
        className="absolute top-[calc(1.25rem+env(safe-area-inset-top))] right-5 h-11 cursor-pointer rounded-full bg-white/90 px-5 text-sm font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.2)] outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-ring/50 md:right-6"
      >
        Skip intro
      </button>
    </div>
  );
}

// Puts the windows of the homepage exactly on top of the last picture of the video, fades
// the video out and moves the windows to their places. Returns a function that stops it.
function zoomOut(video: HTMLVideoElement, film: (typeof videos)["wide"], onDone: () => void) {
  const hero = document.querySelector<HTMLElement>(".home-hero");
  const row = hero?.querySelector<HTMLElement>("ul");
  const frame = hero?.querySelectorAll(".plane-frame")[1]?.getBoundingClientRect();
  const title = hero?.querySelector("h1");
  const wall = hero?.querySelector(".plane-wall");
  if (!row || !frame || !title || !wall) return null;

  scrollTo(0, 0);
  const screen = video.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  // object-cover makes the video larger until it fills the screen.
  const filmScale = Math.max(screen.width / film.width, screen.height / film.height);
  const largest = (film.window * film.height * filmScale) / frame.height;
  const centerX = frame.left + frame.width / 2;
  const centerY = frame.top + frame.height / 2;
  const wayX = screen.left + screen.width / 2 - centerX;
  const wayY = screen.top + screen.height / 2 - centerY;

  document.documentElement.dataset.intro = "landing";
  row.style.transformOrigin = `${centerX - box.left}px ${centerY - box.top}px`;

  // Dividing the size by the same number each time looks like an even zoom.
  const steps = Array.from({ length: 41 }, (_, index) => {
    const scale = largest ** (1 - ease(index / 40));
    const away = largest === 1 ? 0 : (scale - 1) / (largest - 1);
    return { transform: `translate(${wayX * away}px, ${wayY * away}px) scale(${scale})` };
  });
  const names = row.querySelectorAll("li > p");
  const appear = { duration: 550, easing: "ease-in-out", fill: "both" } as const;
  const animations = [
    video.parentElement!.animate({ opacity: [1, 0] }, { duration: fadeTime, fill: "forwards", easing: "ease-in-out" }),
    row.animate(steps, { delay: fadeTime, duration: zoomTime, fill: "both" }),
    wall.animate({ opacity: [1, 0] }, { ...appear, delay: fadeTime + 1100, duration: 650 }),
    title.animate(
      { opacity: [0, 1], transform: ["translateY(1.5rem)", "none"] },
      { ...appear, delay: fadeTime + 1300, easing: "ease-out" },
    ),
    ...Array.from(names, (name) => name.animate({ opacity: [0, 1] }, { ...appear, delay: fadeTime + 1300 })),
  ];

  let isStopped = false;
  Promise.all(animations.map((animation) => animation.finished)).then(
    () => {
      if (isStopped) return;
      document.documentElement.dataset.introLanded = "yes";
      onDone();
    },
    () => {}, // stopped halfway
  );
  return () => {
    isStopped = true;
    animations.forEach((animation) => animation.cancel());
    row.style.transformOrigin = "";
  };
}
