import { CountryMenu } from "@/components/country-menu";
import { countries } from "@/data/countries";
import { everywhere } from "@/lib/visitor";
import type { Visitor } from "@/types";

export function VisitorCountry({ visitor }: { visitor: Visitor }) {
  const country = countries.find((item) => item.code === visitor.countryCode);
  // For a country without places yet, such as Japan, we still show its name.
  const name =
    country?.name ??
    (visitor.countryCode
      ? new Intl.DisplayNames("en", { type: "region" }).of(visitor.countryCode)
      : "Everywhere");

  return (
    <CountryMenu
      label={name ?? "Everywhere"}
      value={visitor.chosen ? visitor.countryCode || everywhere : ""}
      options={countries.map(({ code, name }) => ({ code, name }))}
      everywhere={everywhere}
    />
  );
}
