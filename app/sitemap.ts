import type { MetadataRoute } from "next";

import { getListingUrl } from "@/lib/listings";
import { getAllAddresses } from "@/lib/places";
import { siteUrl } from "@/lib/supabase";

// The list of pages for search engines, at /sitemap.xml.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["/", "/homes", "/hotels", "/privacy", "/terms", "/cookies", "/cancellation"];
  const listings = await getAllAddresses();
  return [...pages, ...listings.map(getListingUrl)].map((path) => ({ url: `${siteUrl}${path}` }));
}
