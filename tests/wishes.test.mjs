import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Node doesn't know that "@/" means this project's folder, so we tell it.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context),
});
const { checkWishes, emptyWishes, findQuote, getChips, hasBeds, hasOnlyKnownNumbers, hasPrice } = await import("../lib/wishes.ts");

const places = ["Lahore", "Pakistan", "London"];
const today = "2026-12-24";
const check = (raw) => checkWishes(raw, places, today);

test("keeps a normal search", () => {
  const wishes = check({ type: "homes", adults: 4, maxPrice: 200, propertyTypes: ["Cabin"], words: [["Quiet", "calm"]] });
  assert.equal(wishes.type, "homes");
  assert.equal(wishes.adults, 4);
  assert.equal(wishes.maxPrice, 200);
  assert.deepEqual(wishes.propertyTypes, ["Cabin"]);
  assert.deepEqual(wishes.words, [["quiet", "calm"]]);
});

test("drops everything the AI makes up", () => {
  const wishes = check({
    type: "castles", places: ["Atlantis", "Lahore"], propertyTypes: ["Castle"], amenities: ["helipad", "pool"],
    adults: "many", bedrooms: -2, maxPrice: "free", sortBy: "magic", priceFor: "year", words: ["quiet", [5, "x); drop", ".*"]],
    from: "2027-02-30", to: "2027-03-02", secret: "?",
  });
  assert.deepEqual(wishes, { ...emptyWishes, places: ["Lahore"], amenities: ["pool"] });
});

test("answers that aren't an object become an empty search", () => {
  for (const raw of [null, undefined, "hi", 7, []]) assert.deepEqual(check(raw), emptyWishes);
});

test("dates must be real, in the future and in order", () => {
  const dates = (raw) => [check(raw).from, check(raw).to];
  assert.deepEqual(dates({ from: "2027-01-10", to: "2027-01-12" }), ["2027-01-10", "2027-01-12"]);
  assert.deepEqual(dates({ from: "2027-01-30", nights: 3 }), ["2027-01-30", "2027-02-02"]);
  assert.deepEqual(dates({ from: "2026-12-23", to: "2026-12-26" }), ["", ""]);
  assert.deepEqual(dates({ from: "2027-01-12", to: "2027-01-10" }), ["", ""]);
  assert.deepEqual(dates({ from: "2027-01-12", to: "2028-01-10" }), ["", ""]);
  assert.deepEqual(dates({ from: "2027-01-12" }), ["", ""]);
});

test("checking twice changes nothing", () => {
  const wishes = check({ adults: 2, children: 1, nights: 3, places: ["London"], maxPrice: 99.5, words: [["sea view"]] });
  assert.equal(wishes.maxPrice, 99);
  assert.deepEqual(check(wishes), wishes);
});

test("every wish has a button that takes away only that wish", () => {
  const wishes = check({ type: "hotels", places: ["Lahore"], adults: 2, maxPrice: 150, amenities: ["pool", "gym"] });
  const chips = getChips(wishes);
  assert.deepEqual(chips.map((chip) => chip.label), ["Hotels", "Lahore", "2 guests", "Up to $150 a night", "Pool", "Gym"]);
  assert.deepEqual(chips[4].without, { ...wishes, amenities: ["gym"] });
  assert.deepEqual(getChips(emptyWishes), []);
});

test("a price limit only counts when the guest wrote it", () => {
  const yes = [["under $200", 200], ["max 1,500 dollars", 1500], ["up to 1.5k", 1500], ["two hundred dollars", 200], ["۲۰۰ ڈالر", 200], ["$99.50", 99]];
  const no = [["2guest, 1infants best hotels at reasonable price", 150], ["cheap cabin for 4", 100], ["2 people", 200]];
  for (const [text, price] of yes) assert.equal(hasPrice(text, price), true, text);
  for (const [text, price] of no) assert.equal(hasPrice(text, price), false, text);
});

test("counts the beds of a hotel room", () => {
  const room = { beds: "1 king bed, 2 single beds" };
  assert.equal(hasBeds(room, { beds: 2, bedKind: "single" }), true);
  assert.equal(hasBeds(room, { beds: 2, bedKind: "king" }), false);
  assert.equal(hasBeds(room, { beds: 3, bedKind: "" }), true);
  assert.equal(hasBeds(room, { beds: 0, bedKind: "queen" }), false);
  assert.equal(hasBeds(room, { beds: 0, bedKind: "" }), true);
});

test("an answer may only use numbers from our data", () => {
  const source = JSON.stringify({ perNight: 1250, rating: 4.92, from: "2027-01-10", cleaning: 45 });
  for (const text of ["It costs $1,250 a night.", "Rated 4.9, from January 10.", "These 2 fit.", "No numbers."]) {
    assert.equal(hasOnlyKnownNumbers(text, source), true, text);
  }
  for (const text of ["It costs $99 a night.", "Get 20% off!", "Rated 4.8.", "صرف ۹۹ ڈالر"]) {
    assert.equal(hasOnlyKnownNumbers(text, source), false, text);
  }
});

test("quotes the sentence with the word, only at the start of a word", () => {
  const text = "Trails behind the house. The valley is quiet at night!";
  assert.equal(findQuote(text, ["calm", "quiet"]), "The valley is quiet at night!");
  assert.equal(findQuote("An unquiet place.", ["quiet"]), undefined);
});
