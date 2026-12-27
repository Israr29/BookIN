import { WelcomeCard } from "@/components/welcome-card";
import { getListingUrl, money } from "@/lib/listings";
import { findPlace } from "@/lib/places";

// Loads the cabin in the moving picture, so its price is always the real one.
export async function Welcome() {
  // This is on every page, so the pages must still work when the database is away.
  const cabin = await findPlace("home", "emerald-lake-cabin").catch(() => undefined);
  if (cabin?.type !== "home") return null;

  return (
    <WelcomeCard
      cabinId={cabin.id}
      cabinUrl={getListingUrl(cabin)}
      details={`${cabin.city}, ${cabin.country} · ${money(cabin.pricePerNight)} a night`}
    />
  );
}
