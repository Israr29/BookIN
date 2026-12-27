// The photo on the card that someone just clicked. The page of that home or hotel
// shows it right away, until its own larger photo has loaded.
type OpenedPhoto = { id: string; url: string } | null;

let opened: OpenedPhoto = null;

export const getOpenedPhoto = () => opened;

// "image" is the picture the browser already has, so it shows without waiting.
export function rememberPhoto(id: string, image?: HTMLImageElement | null) {
  opened = image?.currentSrc ? { id, url: image.currentSrc } : null;
}

export function forgetPhoto(id: string) {
  if (opened?.id === id) opened = null;
}
