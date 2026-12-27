import type { Country } from "@/types";

// Every country we have a place in. The names match the ones in listings.ts.
export const countries: Country[] = [
  { code: "AU", name: "Australia", continent: "OC" },
  { code: "BR", name: "Brazil", continent: "SA" },
  { code: "CA", name: "Canada", continent: "NA" },
  { code: "GR", name: "Greece", continent: "EU" },
  { code: "NL", name: "Netherlands", continent: "EU" },
  { code: "PK", name: "Pakistan", continent: "AS" },
  { code: "PT", name: "Portugal", continent: "EU" },
  { code: "SI", name: "Slovenia", continent: "EU" },
  { code: "ZA", name: "South Africa", continent: "AF" },
  { code: "ES", name: "Spain", continent: "EU" },
  { code: "LK", name: "Sri Lanka", continent: "AS" },
  { code: "SE", name: "Sweden", continent: "EU" },
  { code: "CH", name: "Switzerland", continent: "EU" },
  { code: "TH", name: "Thailand", continent: "AS" },
  { code: "AE", name: "United Arab Emirates", continent: "AS" },
  { code: "GB", name: "United Kingdom", continent: "EU" },
  { code: "US", name: "United States", continent: "NA" },
];
