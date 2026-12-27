"use server";

import { refresh } from "next/cache";

import { getPlacesById, isListingId } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { isAllowed } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import type { FormResult } from "@/types";

const failed: FormResult = { ok: false, error: "We couldn't save that. Please try again." };

// Anyone can call a server action, so each one checks the login itself. The
// database then checks again that the wishlist belongs to that person.
async function getDatabase() {
  const session = await getSession();
  if (!session) return null;
  const limit = { name: "wishlist", who: session.user.id, max: 60, minutes: 5 };
  return (await isAllowed(limit)) ? session.supabase : null;
}

function finish(error: { code: string } | null): FormResult {
  if (error) {
    reportProblem("Could not change a wishlist", error);
    return failed;
  }
  refresh();
  return { ok: true };
}

function cleanName(name: unknown) {
  const text = typeof name === "string" ? name.trim() : "";
  return text.length > 0 && text.length <= 50 ? text : null;
}

export async function saveListing(listingId: string, wishlistId: string): Promise<FormResult> {
  const database = await getDatabase();
  if (!database || !isListingId(listingId)) return failed;
  const [listing] = await getPlacesById([listingId]);
  if (!listing) return failed;
  const { error } = await database
    .from("wishlist_items")
    .insert({ wishlist_id: wishlistId, listing_id: listingId });
  // 23505 means it was already in this wishlist, which is fine.
  return finish(error?.code === "23505" ? null : error);
}

export async function createWishlist(name: string, listingId: string): Promise<FormResult> {
  const database = await getDatabase();
  const clean = cleanName(name);
  if (!database) return failed;
  if (!clean) return { ok: false, error: "Use a name with 1 to 50 characters." };
  const { data, error } = await database.from("wishlists").insert({ name: clean }).select("id").single();
  return error ? finish(error) : saveListing(listingId, data.id);
}

export async function removeListing(listingId: string): Promise<FormResult> {
  const database = await getDatabase();
  if (!database) return failed;
  const { error } = await database.from("wishlist_items").delete().eq("listing_id", listingId);
  return finish(error);
}

export async function renameWishlist(wishlistId: string, name: string): Promise<FormResult> {
  const database = await getDatabase();
  const clean = cleanName(name);
  if (!database) return failed;
  if (!clean) return { ok: false, error: "Use a name with 1 to 50 characters." };
  const { error } = await database.from("wishlists").update({ name: clean }).eq("id", wishlistId);
  return finish(error);
}

export async function deleteWishlist(wishlistId: string): Promise<FormResult> {
  const database = await getDatabase();
  if (!database) return failed;
  const { error } = await database.from("wishlists").delete().eq("id", wishlistId);
  return finish(error);
}
