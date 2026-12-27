import { countries } from "@/data/countries";
import { findPlaces } from "@/lib/places";
import type { Continent, Listing, Visitor } from "@/types";

const continentNames: Record<Continent, string> = {
  AF: "Africa",
  AS: "Asia",
  EU: "Europe",
  NA: "North America",
  OC: "Oceania",
  SA: "South America",
};

// Some country names need "the" in a sentence.
const namesWithThe = ["AE", "GB", "NL", "US"];

const findCountry = (name: string) => countries.find((country) => country.name === name);

// 0 is the visitor's own country, 1 the same continent, 2 everywhere else.
function getDistance(countryName: string, visitor: Visitor) {
  const country = findCountry(countryName);
  if (country && country.code === visitor.countryCode) return 0;
  if (country && country.continent === visitor.continent) return 1;
  return 2;
}

// Puts the visitor's own country first, then the same continent. Places at the
// same distance keep the order they had.
export function sortForVisitor<Item extends { country: string }>(items: Item[], visitor: Visitor) {
  return items.toSorted(
    (a, b) => getDistance(a.country, visitor) - getDistance(b.country, visitor),
  );
}

// Tells the database to put the visitor's own country first, then their continent.
export function getOrder(visitor: Visitor) {
  return {
    ownCountry: countries.find((country) => country.code === visitor.countryCode)?.name,
    nearCountries: countries
      .filter((country) => country.continent === visitor.continent)
      .map((country) => country.name),
  };
}

// The area to show first, and its places. A country with only one or two places
// would look empty, so then we use the whole continent.
export async function getLocalArea(type: Listing["type"], visitor: Visitor, minimum: number, count: number) {
  const order = getOrder(visitor);
  const own = countries.find((country) => country.code === visitor.countryCode);
  if (own) {
    const { listings } = await findPlaces({ type, inCountries: [own.name] }, count);
    if (listings.length >= minimum) {
      const name = namesWithThe.includes(own.code) ? `the ${own.name}` : own.name;
      return { name, listings, countries: [own.name] };
    }
  }
  if (visitor.continent) {
    const { listings } = await findPlaces({ type, inCountries: order.nearCountries, ...order }, count);
    if (listings.length >= minimum) {
      return { name: continentNames[visitor.continent], listings, countries: order.nearCountries };
    }
  }
  return null;
}
