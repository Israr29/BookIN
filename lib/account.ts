import "server-only";

import { createHash } from "node:crypto";
import { connection } from "next/server";
import { cache } from "react";

import { getPlacesById } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { getSession } from "@/lib/session";
import { type getSupabase, isLoginReady } from "@/lib/supabase";
import { mayUseAI } from "@/lib/visitor";
import type { Account, User, Wishlist } from "@/types";

// Who is visiting, and what they saved. cache() makes the header, the hearts
// and the page share one lookup.
export const getAccount = cache(async (): Promise<Account> => {
  await connection(); // waits for a real visit, so this is never built ahead of time
  const loggedOut: Account = {
    user: null,
    owner: "guest",
    wishlists: [],
    isLoginReady,
    hasGoogle: process.env.GOOGLE_LOGIN === "on",
    hasAI: await mayUseAI(),
  };
  const session = await getSession();
  if (!session) return loggedOut;

  const { supabase, user } = session;
  const email = user.email ?? "";
  return {
    ...loggedOut,
    user: { name: getName(user.user_metadata, email), email },
    owner: createHash("sha256").update(user.id).digest("base64url").slice(0, 16),
    wishlists: await getWishlists(supabase),
  };
});

export function getName(details: Record<string, unknown> | undefined, email: string): User["name"] {
  // Our form saves "name" and Google sends "full_name".
  const name = details?.name ?? details?.full_name;
  return typeof name === "string" && name.trim() ? name.trim() : email.split("@")[0];
}

async function getWishlists(supabase: Awaited<ReturnType<typeof getSupabase>>): Promise<Wishlist[]> {
  // There is no filter on the user here because the database only returns
  // rows that belong to them. See supabase/wishlists.sql.
  const { data, error } = await supabase
    .from("wishlists")
    .select("id, name, wishlist_items(listing_id)")
    .order("created_at", { ascending: false })
    .order("created_at", { referencedTable: "wishlist_items", ascending: false });
  if (error) {
    reportProblem("Could not load the wishlists", error);
    return [];
  }
  const wishlists = data.map((row) => ({
    id: row.id,
    name: row.name,
    listingIds: row.wishlist_items.map((item) => item.listing_id),
  }));

  const newest = new Set(wishlists.flatMap(({ listingIds }) => listingIds.slice(0, 1)));
  const places = await getPlacesById([...newest]).catch(() => []); // no covers is better than no page
  return wishlists.map((wishlist) => ({
    ...wishlist,
    cover: places.find((place) => place.id === wishlist.listingIds[0])?.photos[0],
  }));
}
