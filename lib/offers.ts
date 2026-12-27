import { cacheLife } from "next/cache";

import type { Offer } from "@/lib/booking";
import { database } from "@/lib/supabase";

// The discount that everyone may see, for the discount card on the home and hotel pages. You
// change it in Supabase: Table Editor > discounts. Without one, or when Supabase is away, the
// pages simply have no card.
export async function getOffer(): Promise<Offer | null> {
  return loadOffer().catch(() => null);
}

async function loadOffer(): Promise<Offer | null> {
  "use cache";
  cacheLife("minutes");
  if (!database) return null;
  const { data, error } = await database.rpc("get_offer").maybeSingle<{ code: string; percent: number; ends_on: string | null }>();
  if (error?.code === "PGRST202") return null; // supabase/bookings.sql hasn't been run again yet
  if (error) throw new Error(`Supabase couldn't load the offer (${error.code}).`);
  return data && { code: data.code, percent: data.percent, endsOn: data.ends_on };
}
