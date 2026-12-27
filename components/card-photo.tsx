"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { NearPhoto } from "@/components/near-photo";
import { getPhotoUrl } from "@/lib/listings";
import { cn } from "@/lib/utils";
import type { Photo } from "@/types";

// The photo on a card. When the mouse is over the card, the camera moves closer and the
// second photo, mostly a room inside, comes in. That photo only loads at the first hover.
// "isTop" is for cards that already show when the page opens. The card around it is an <article className="group">.
type Props = { photos: Photo[]; sizes: string; shape?: string; isTop?: boolean };

export function CardPhoto({ photos, sizes, shape, isTop }: Props) {
  const FirstPhoto = isTop ? Image : NearPhoto;
  const [first, second] = photos;
  const frame = useRef<HTMLDivElement>(null);
  const [isWanted, setIsWanted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const card = frame.current?.closest("article");
    const want = (event: PointerEvent) => {
      if (event.pointerType !== "touch") setIsWanted(true);
    };
    card?.addEventListener("pointerenter", want);
    return () => card?.removeEventListener("pointerenter", want);
  }, []);

  return (
    <div ref={frame} className="absolute inset-0">
      <FirstPhoto
        src={getPhotoUrl(first, shape)}
        alt={first.alt}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-900 ease-out motion-safe:group-hover:scale-115"
      />
      {isWanted && second && (
        <Image
          src={getPhotoUrl(second, shape)}
          alt=""
          fill
          sizes={sizes}
          loading="eager"
          onLoad={() => setIsLoaded(true)}
          className={cn(
            "object-cover opacity-0 transition-[opacity,scale] duration-700 ease-out motion-safe:scale-115",
            isLoaded && "motion-safe:group-hover:scale-100 group-hover:opacity-100 group-hover:delay-200",
          )}
        />
      )}
    </div>
  );
}
