"use server";

import { cookies } from "next/headers";

import { countries } from "@/data/countries";
import { isHttps } from "@/lib/supabase";
import { countryCookie, everywhere } from "@/lib/visitor";

// Remembers the country a visitor picks. An empty code goes back to automatic.
export async function chooseCountry(code: string) {
  const store = await cookies();
  if (code === everywhere || countries.some((country) => country.code === code)) {
    store.set(countryCookie, code, {
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      httpOnly: true,
      secure: isHttps,
    });
  } else {
    store.delete(countryCookie);
  }
}
