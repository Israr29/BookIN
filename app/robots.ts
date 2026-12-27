import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/supabase";

// Tells search engines what they may visit. Private pages say for themselves that they don't
// want to be found ("robots" in their metadata).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
