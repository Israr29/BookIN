// Google only allows its free Gemini plan for visitors outside the European Economic Area,
// Switzerland and the United Kingdom (https://ai.google.dev/gemini-api/terms). The trip
// helper and the AI in the compare window are off for visitors from these countries.
const noFreeAI = new Set(
  [
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE", // European Union
    "GF GP MF MQ RE YT AX", // parts of France and Finland with their own code
    "IS LI NO CH GB",
  ].flatMap((codes) => codes.split(" ")),
);

// The hosting company tells us the country. When a hosted site doesn't know it, the AI
// stays off to be safe. Your own computer never knows it, and there the AI works.
export function isAICountry(code: string | null, isHosted: boolean) {
  if (!code) return !isHosted;
  const country = code.toUpperCase();
  return /^[A-Z]{2}$/.test(country) && country !== "XX" && !noFreeAI.has(country);
}
