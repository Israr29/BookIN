import "server-only";

import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.SUPABASE_URL ?? "";
const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";

// False until .env.local has the two Supabase values. The site still works,
// only without login.
export const isLoginReady = Boolean(url && key);

export const siteUrl = process.env.SITE_URL || "http://localhost:3000";

// Passwords and login cookies must never travel over plain http. Only a
// computer talking to itself may use it.
for (const address of [siteUrl, url].filter(Boolean)) {
  const { protocol, hostname } = new URL(address);
  if (protocol !== "https:" && !["localhost", "127.0.0.1"].includes(hostname)) {
    throw new Error("SITE_URL and SUPABASE_URL must start with https://");
  }
}
export const isHttps = siteUrl.startsWith("https://");

// Supabase normally answers in less than a second. After this long we stop waiting, so a
// visitor sees "Try again" instead of a page that loads forever.
const patience = 8_000; // milliseconds

// While the site is being built nobody is waiting, and one slow answer would stop the whole
// build. So then a slow question is asked again.
const isBuilding = process.env.NEXT_PHASE === "phase-production-build";

const fetchInTime: typeof fetch = async (input, options) => {
  for (let triesLeft = isBuilding ? 3 : 1; ; triesLeft--) {
    const tooLate = AbortSignal.timeout(patience);
    const signal = options?.signal ? AbortSignal.any([options.signal, tooLate]) : tooLate;
    try {
      const response = await fetch(input, { ...options, signal });
      if (!isBuilding) return response;
      // Waits for the whole answer, because it can also stop halfway.
      const body = await response.arrayBuffer();
      return new Response(body.byteLength ? body : null, response);
    } catch (error) {
      if (!tooLate.aborted) throw error;
      // Supabase's own code tries again after most errors, but not after this one.
      if (triesLeft === 1) throw new DOMException("Supabase didn't answer in time", "AbortError");
    }
  }
};
const options = { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchInTime } };

// For things everyone may see, such as homes and hotels. It doesn't know who is
// visiting, so its answers can be shared between visitors.
export const database = isLoginReady
  ? createClient(url, key, options)
  : null;

// Only for saving bookings and payments. The secret key skips every security rule
// in the database, so it must never reach the browser.
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
export const adminDatabase = url && secretKey ? createClient(url, secretKey, options) : null;

// Someone who doesn't visit for 30 days has to log in again.
const maxAge = 60 * 60 * 24 * 30;

export function createSupabase({ getAll, setAll }: Required<Pick<CookieMethodsServer, "getAll" | "setAll">>) {
  return createServerClient(url, key, {
    cookies: {
      getAll,
      // Supabase keeps cookies for 400 days, so shorten the ones it sets. A
      // maxAge of 0 deletes a cookie and stays as it is.
      setAll: (changes, headers) =>
        setAll(
          changes.map(({ name, value, options }) => ({
            name,
            value,
            options: { ...options, maxAge: Math.min(options.maxAge ?? maxAge, maxAge) },
          })),
          headers,
        ),
    },
    global: { fetch: fetchInTime },
    // httpOnly hides the login from scripts running in the browser, so a
    // harmful script can't steal it. Every login step runs on our server.
    cookieOptions: { httpOnly: true, secure: isHttps, sameSite: "lax" },
  });
}

// For pages, server actions and route handlers.
export async function getSupabase() {
  const store = await cookies();
  return createSupabase({
    getAll: () => store.getAll(),
    setAll(changes) {
      try {
        for (const { name, value, options } of changes) store.set(name, value, options);
      } catch {
        // Pages can't change cookies. proxy.ts already renewed the login.
      }
    },
  });
}

// Only allows addresses on our own site, so a link can't send someone
// elsewhere after they log in.
export function getSafePath(path: string | null) {
  const target = URL.parse(path ?? "/", siteUrl);
  if (!target || target.origin !== new URL(siteUrl).origin || target.pathname.startsWith("//")) {
    return "/";
  }
  return target.pathname + target.search;
}
