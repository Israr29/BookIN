"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

// A photo that only loads when it is almost on the screen. The browser's own
// loading="lazy" starts much earlier: on a phone it fetched every photo of the homepage at
// once, also the ones at the end of each row. For photos with "fill", in a box.
export function NearPhoto({ alt, ...props }: ImageProps) {
  const spot = useRef<HTMLSpanElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    if (!spot.current) return;
    const options: IntersectionObserverInit & { scrollMargin: string } = {
      rootMargin: "500px 300px",
      scrollMargin: "0px 300px", // the same inside a row that scrolls sideways
    };
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setIsNear(true);
      observer.disconnect();
    }, options);
    observer.observe(spot.current);
    return () => observer.disconnect();
  }, []);

  if (isNear) return <Image alt={alt} {...props} />;
  return (
    <span ref={spot} className="absolute inset-0">
      {/* For search engines and browsers without JavaScript. */}
      <noscript>
        <Image alt={alt} {...props} />
      </noscript>
    </span>
  );
}
