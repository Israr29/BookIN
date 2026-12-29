import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const isHttps = process.env.SITE_URL?.startsWith("https://");

// Tells the browser what this site may load and who may show it. If a harmful
// script ever got in, it could not send data to another website.
const contentRules = [
  "default-src 'self'",
  // analytics.ahrefs.com counts the visits, see components/visit-counter.tsx.
  `script-src 'self' 'unsafe-inline' https://analytics.ahrefs.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://images.unsplash.com",
  "font-src 'self'",
  `connect-src 'self' https://analytics.ahrefs.com https://tiles.openfreemap.org${isDev ? " ws:" : ""}`, // the map on the search page
  "worker-src 'self' blob:", // that map draws in the background
  "frame-src https://www.openstreetmap.org", // the map on each home and hotel
  "object-src 'none'",
  "base-uri 'self'",
  // Google login leaves our site through Supabase.
  `form-action 'self' https://accounts.google.com ${process.env.SUPABASE_URL ?? ""}`.trim(),
  "frame-ancestors 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentRules },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Browsers then only use https for this site, for two years.
  ...(isHttps ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  headers: async () => [
    { source: "/(.*)", headers: securityHeaders },
    // Browsers keep these for a month, so a changed file needs a new name.
    {
      source: "/:folder(icons|intro|welcome|sounds|lost)/:file*",
      headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
    },
  ],
  poweredByHeader: false,
  // Unsplash resizes its photos itself, see lib/image-loader.ts. The originals we ask for
  // are 1600 pixels wide, so larger sizes would only cost time.
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    imageSizes: [32, 48, 64, 96, 128, 256, 320, 384, 480],
    deviceSizes: [640, 750, 828, 1080, 1200, 1600],
  },
  // Next.js prints what forms send in the terminal. Ours hold passwords and
  // addresses, so we turn that off.
  logging: { serverFunctions: false },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
