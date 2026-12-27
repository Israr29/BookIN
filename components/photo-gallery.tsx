"use client";

import { Images } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

import { PhotoSlider } from "@/components/photo-slider";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getPhotoUrl } from "@/lib/listings";
import { forgetPhoto, getOpenedPhoto } from "@/lib/opened-photo";
import { cn } from "@/lib/utils";
import type { Photo } from "@/types";

// Phones swipe through the photos. Larger screens show them side by side.
// Both can open every photo in full, with the photographer's name.
export function PhotoGallery({ id, photos }: { id: string; photos: Photo[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const shown = photos.slice(0, 3);

  // The photo from the clicked card stays behind the first one while that loads.
  const [opened] = useState(getOpenedPhoto);
  const firstStyle = opened?.id === id ? { backgroundImage: `url("${opened.url}")` } : undefined;
  useEffect(() => () => forgetPhoto(id), [id]);

  return (
    <>
      <div className="photo-drift relative aspect-square max-h-[60vh] w-full bg-muted bg-cover bg-center md:hidden" style={firstStyle}>
        <PhotoSlider
          slides={photos.map((photo) => ({ url: getPhotoUrl(photo), alt: photo.alt }))}
          sizes="(min-width: 768px) 1px, 100vw" // hidden on larger screens
          onOpen={() => setIsOpen(true)}
        />
      </div>

      <div
        className={cn(
          "relative hidden h-[min(58vh,30rem)] min-h-80 gap-2 overflow-hidden rounded-2xl md:grid",
          shown.length === 3 ? "grid-cols-3 grid-rows-2" : shown.length === 2 && "grid-cols-2",
        )}
      >
        {shown.map((photo, index) => {
          const isLarge = shown.length === 3 && index === 0;
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => setIsOpen(true)}
              style={index === 0 ? firstStyle : undefined}
              className={cn(
                "group relative cursor-pointer overflow-hidden bg-muted bg-cover bg-center outline-none after:absolute after:inset-0 focus-visible:after:ring-4 focus-visible:after:ring-ring focus-visible:after:ring-inset",
                isLarge && "col-span-2 row-span-2",
              )}
            >
              <Image
                src={getPhotoUrl(photo)}
                alt={photo.alt}
                fill
                loading={index === 0 ? "eager" : "lazy"}
                sizes={isLarge ? "(min-width: 1200px) 750px, 66vw" : "(min-width: 1200px) 560px, 50vw"}
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-104 motion-reduce:transition-none"
              />
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="absolute right-4 bottom-4 z-20 flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-foreground bg-background px-3 text-sm font-medium outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Images className="size-4" aria-hidden /> Show all photos
        </button>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 sm:max-w-none">
          <DialogTitle className="px-5 py-5 text-base font-semibold">Photos</DialogTitle>
          <ul className="flex-1 space-y-8 overflow-y-auto px-5 pb-12">
            {photos.map((photo) => (
              <li key={photo.id} className="mx-auto max-w-4xl">
                {/* Shows the whole photo, whatever its shape. */}
                <Image
                  src={getPhotoUrl(photo)}
                  alt={photo.alt}
                  width={1600}
                  height={1067}
                  sizes="(min-width: 900px) 900px, 100vw"
                  className="h-auto w-full rounded-lg bg-muted"
                />
                <p className="mt-2 text-sm text-muted-foreground">
                  Photo by{" "}
                  <a
                    href={`https://unsplash.com/@${photo.username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2"
                  >
                    {photo.photographer}
                  </a>{" "}
                  on Unsplash
                </p>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
