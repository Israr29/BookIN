import type { ImageLoaderProps } from "next/image";

// next/image asks this for the address of a photo in the size that a screen needs. Unsplash
// makes that size itself, as WebP. So photos don't go through our server, and don't use up
// Vercel's free limit for resizing.
export default function loadImage({ src, width, quality }: ImageLoaderProps) {
  // Our own icons are small already.
  if (!src.startsWith("https://images.unsplash.com/")) return `${src}?w=${width}`;
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  // Unsplash's 50 looks the same as 75 on a screen, and is almost a third smaller. Small
  // photos can go even lower.
  url.searchParams.set("q", String(quality ?? (width < 640 ? 35 : 50)));
  return url.href;
}
