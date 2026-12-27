"use client";

import { useState } from "react";

import { PhotoMorph } from "@/components/photo-morph";
import { getOpenedPhoto } from "@/lib/opened-photo";
import { cn } from "@/lib/utils";

// Stands where the photos of a home or hotel will be. After a click on a card, that
// card's photo grows into the first one.
export function LoadingPhotos() {
  const [opened] = useState(getOpenedPhoto);
  const firstClass = "size-full md:col-span-2 md:row-span-2";
  const emptyClass = "animate-pulse bg-muted";

  return (
    <div className="grid gap-2 overflow-hidden max-md:aspect-square max-md:max-h-[60vh] max-md:w-full md:h-[min(58vh,30rem)] md:min-h-80 md:grid-cols-3 md:grid-rows-2 md:rounded-2xl">
      {opened ? (
        <PhotoMorph id={opened.id}>
          <div className={cn(firstClass, "bg-cover bg-center")} style={{ backgroundImage: `url("${opened.url}")` }} />
        </PhotoMorph>
      ) : (
        <div className={cn(firstClass, emptyClass)} />
      )}
      <div className={cn(emptyClass, "max-md:hidden")} />
      <div className={cn(emptyClass, "max-md:hidden")} />
    </div>
  );
}
