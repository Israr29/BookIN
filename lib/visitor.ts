import { cacheLife } from "next/cache";
import { cookies, headers } from "next/headers";

import { countries } from "@/data/countries";
import { isAICountry } from "@/lib/ai-countries";
import type { Continent, Visitor } from "@/types";

export const countryCookie = "bookin-country";
export const everywhere = "ALL";

const continents: string[] = ["AF", "AS", "EU", "NA", "OC", "SA"] satisfies Continent[];

function toVisitor(code: string, continent = "", chosen = false): Visitor {
  const known = countries.find((country) => country.code === code);
  return {
    countryCode: /^[A-Z]{2}$/.test(code) ? code : "",
    continent: known?.continent ?? (continents.includes(continent) ? (continent as Continent) : ""),
    chosen,
  };
}

// Finds the visitor's country in this order:
// 1. the country they picked in the menu, saved in a cookie
// 2. the country the hosting company found from their IP address
// 3. on your own computer only, a free lookup service
export async function getVisitor(): Promise<Visitor> {
  const picked = (await cookies()).get(countryCookie)?.value;
  if (picked === everywhere) return toVisitor("", "", true);
  if (picked && countries.some((country) => country.code === picked)) {
    return toVisitor(picked, "", true);
  }

  // Vercel and Cloudflare look up the IP address before our code runs and
  // send us the country, so we never have to touch the address itself.
  const list = await headers();
  const code = getCountryCode(list);
  if (code) return toVisitor(code, list.get("x-vercel-ip-continent") ?? "");

  if (process.env.NODE_ENV === "development") {
    try {
      const found = await lookUpThisComputer();
      return toVisitor(found.country, found.continent);
    } catch {
      // No internet, or the service is down. Show places from everywhere.
    }
  }
  return toVisitor("");
}

const getCountryCode = (list: Headers) => list.get("x-vercel-ip-country") ?? list.get("cf-ipcountry");

// Uses where the visitor really is, not the country they picked in the menu.
export async function mayUseAI() {
  return isAICountry(getCountryCode(await headers()), Boolean(process.env.VERCEL));
}

// localhost has no hosting company in front of it, so we ask country.is which
// country this computer's internet connection is in.
async function lookUpThisComputer(): Promise<{ country: string; continent: string }> {
  "use cache";
  cacheLife("hours");

  const response = await fetch("https://api.country.is/?fields=continent", {
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error(`country.is answered ${response.status}`);
  const { country, continent } = await response.json();
  return { country: String(country), continent: String(continent) };
}
