import { Heart } from "lucide-react";
import Image from "next/image";

import { getPhotoUrl } from "@/lib/listings";
import type { Photo } from "@/types";

// The photo of the place that was saved last.
export function WishlistCover({ photo }: { photo?: Photo }) {
  return (
    <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-muted">
      {photo ? (
        <Image
          src={getPhotoUrl(photo)}
          alt=""
          fill
          sizes="(min-width: 768px) 25vw, 46vw"
          className="object-cover"
        />
      ) : (
        <Heart className="size-8 text-input" strokeWidth={1.5} aria-hidden />
      )}
    </span>
  );
}
