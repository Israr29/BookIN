import { HomeSearch } from "@/components/home-search";
import { PlaneWindows, type View } from "@/components/plane-windows";
import { getListingUrl, getPhotoUrl } from "@/lib/listings";
import { sortForVisitor } from "@/lib/nearby";
import { getDestinations, getPlacesById } from "@/lib/places";
import { getVisitor } from "@/lib/visitor";

// What you see through each plane window, one place after the other. These are ids from
// the listings table. Pick places whose first photo still looks good when it is tall.
const windows = [
  ["krabi-garden-resort", "skardu-lake-lodge"],
  ["emerald-lake-cabin", "suffolk-yellow-cottage"],
  ["bohinj-chalet", "camps-bay-villa"],
  ["kassandra-bay-hotel", "naran-pine-cabin"],
];

// The top of the homepage: plane windows with real places, and the search below them.
export async function HomeHero() {
  const places = await getPlacesById(windows.flat()).catch(() => []);
  const views = windows
    .map((ids) =>
      ids.flatMap((id): View[] => {
        const place = places.find((item) => item.id === id);
        if (!place) return [];
        return [{ id, city: place.city, country: place.country, url: getListingUrl(place), photo: getPhotoUrl(place.photos[0], "7:10") }];
      }),
    )
    .filter((list) => list.length > 0);

  // An open calendar needs the whole height of a low screen, so it goes over the header.
  return (
    <section className="home-hero relative z-10 has-data-search-panel:z-41 -mt-2 pt-2 pb-6 md:pb-7">
      {/* The side of the plane. It only shows at the end of the intro (components/intro.tsx). */}
      <div className="plane-wall" />
      <h1 className="px-5 pt-3 pb-4 text-center text-[min(2.5rem,10vw)] leading-none font-semibold tracking-[-0.04em] md:pt-2 md:pb-6 md:text-6xl">
        Take a window seat.
      </h1>
      <PlaneWindows windows={views} />
      {/* No "await" here: the page shows at once and the places near the visitor follow. */}
      <HomeSearch destinations={getSortedDestinations()} />
      <p className="mt-3 px-5 text-center text-[0.8125rem] text-muted-foreground">
        A learning project. The places are samples and the payments are tests.
      </p>
    </section>
  );
}

async function getSortedDestinations() {
  const [visitor, destinations] = await Promise.all([getVisitor(), getDestinations()]);
  return sortForVisitor(destinations, visitor);
}
