import { AttributionControl, LngLat, Map, Marker, MercatorCoordinate, NavigationControl, setWorkerUrl, type LngLatBoundsLike } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { Pin } from "@/lib/listings";

// The map on the search page: MapLibre draws it, OpenFreeMap sends the streets. Both are
// free and need no key. This file is large, so the browser only loads it with the map.

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const styleUrl = "https://tiles.openfreemap.org/styles/positron";

// Their light gray map, in warmer colors.
const colors = [
  ["background", "background-color", "#f4f1ea"],
  ["landuse_residential", "fill-color", "#ebe5d9"],
  ["water", "fill-color", "#cbe2e6"],
  ["waterway", "line-color", "#b4d6dd"],
  ["park", "fill-color", "#e3ebdc"],
  ["landcover_wood", "fill-color", "#e3ebdc"],
] as const;

export function createMap(container: HTMLElement, pins: Pin[], onFail: () => void) {
  const map = new Map({
    container,
    style: styleUrl,
    bounds: getBounds(pins),
    fitBoundsOptions: fitOptions,
    minZoom: -1,
    maxZoom: 17,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    attributionControl: false,
    // Without this, a tall map can't zoom out far enough to show the whole world.
    transformConstrain: ({ lng, lat }, zoom) => ({
      center: new LngLat(lng, Math.max(-75, Math.min(75, lat))),
      zoom,
    }),
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");
  // OpenStreetMap asks everyone who uses its map to name it.
  // On phones the bottom belongs to the "List" button.
  map.addControl(new AttributionControl({ compact: true }), innerWidth < 1024 ? "top-left" : "bottom-left");

  let hasStyle = false;
  map.on("style.load", () => {
    hasStyle = true;
    for (const [layer, property, color] of colors) {
      if (map.getLayer(layer)) map.setPaintProperty(layer, property, color);
    }
  });
  map.on("error", () => {
    if (!hasStyle) onFail();
  });
  return map;
}

const fitOptions = { padding: { top: 60, bottom: 70, left: 50, right: 60 }, maxZoom: 12 };

// Moves the map so that every place fits.
export function showAll(map: Map, pins: Pin[], isAnimated: boolean) {
  const bounds = getBounds(pins);
  if (bounds) map.fitBounds(bounds, { ...fitOptions, duration: isAnimated ? 700 : 0 });
}

function getBounds(pins: Pin[]): LngLatBoundsLike | undefined {
  if (pins.length === 0) return undefined;
  const longitudes = pins.map((pin) => pin.longitude);
  const latitudes = pins.map((pin) => pin.latitude);
  return [Math.min(...longitudes), Math.min(...latitudes), Math.max(...longitudes), Math.max(...latitudes)];
}

// Finds the places whose price tag has room. The others become a dot until the visitor
// zooms in.
export function findTagsWithRoom(pins: Pin[], zoom: number) {
  const worldSize = 512 * 2 ** zoom; // in pixels
  const boxes: { left: number; right: number; top: number; bottom: number }[] = [];
  return pins.filter((pin) => {
    const point = MercatorCoordinate.fromLngLat([pin.longitude, pin.latitude]);
    const x = point.x * worldSize;
    const y = point.y * worldSize;
    const half = 14 + String(pin.price).length * 4.5;
    const box = { left: x - half, right: x + half, top: y - 16, bottom: y + 16 };
    const isFree = boxes.every(
      (other) =>
        box.right < other.left || box.left > other.right || box.bottom < other.top || box.top > other.bottom,
    );
    if (isFree) boxes.push(box);
    return isFree;
  });
}

export { Marker, type Map };
