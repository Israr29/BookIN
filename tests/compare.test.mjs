import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Node doesn't know that "@/" means this project's folder, so we tell it.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context),
});
const { firstAmenities, getAmenityRows, getAskedFacts, readVerdict } = await import("../lib/compare.ts");

const places = [
  { id: "lake", mostGuests: 6, amenities: ["Wifi", "Kitchen", "Fireplace"] },
  { id: "valley", mostGuests: 5, amenities: ["Kitchen", "Fireplace", "Pets allowed"] },
  { id: "hill", mostGuests: 2, amenities: ["Kitchen", "Fireplace"] },
];
const notes = places.map(({ id }) => ({ place: id, text: `About ${id}.` }));

test("shows first what the guest asked for, then what is different", () => {
  const names = (wanted) => getAmenityRows(places, wanted).map((row) => row.name);
  assert.deepEqual(names(), ["Wifi", "Pets allowed", "Kitchen", "Fireplace"]);
  assert.deepEqual(names(["Pets allowed", "Fireplace"]), ["Fireplace", "Pets allowed", "Wifi", "Kitchen"]);
  assert.deepEqual(getAmenityRows(places)[1], { name: "Pets allowed", has: [false, true, false], isWanted: false });
});

test("reads the AI's choice", () => {
  const verdict = readVerdict({ best: "valley", notes, wanted: ["Pets allowed", "Helipad"] }, places, 0);
  assert.deepEqual(verdict, {
    bestId: "valley",
    notes: { lake: "About lake.", valley: "About valley.", hill: "About hill." },
    wanted: ["Pets allowed"],
    asked: [],
  });
});

test("the first rows show something of every place, in any order", () => {
  const naran = ["Wifi", "Kitchen", "Wood stove", "Mountain view", "Heating", "Fireplace", "Washer", "Hiking trails", "Pets allowed"];
  const butte = ["Wifi", "Kitchen", "Wood stove", "Mountain view", "Heating", "Fireplace", "Washer", "Hiking trails", "Pets allowed"];
  const villa = ["Wifi", "Kitchen", "Pool", "Air conditioning", "Garden"];
  const orders = [[naran, butte, villa], [naran, villa, butte], [butte, naran, villa], [butte, villa, naran], [villa, naran, butte], [villa, butte, naran]];
  for (const order of orders) {
    const rows = getAmenityRows(order.map((amenities) => ({ amenities })));
    assert.equal(rows.length, 12); // none is lost
    const first = rows.slice(0, firstAmenities).map((row) => row.name);
    for (const name of ["Pool", "Air conditioning", "Garden"]) assert.ok(first.includes(name), `${name} in ${first}`);
    assert.deepEqual(rows.slice(-2).map((row) => row.name).sort(), ["Kitchen", "Wifi"]); // the same everywhere
  }
  const wanted = getAmenityRows([naran, butte, villa].map((amenities) => ({ amenities })), ["Pool", "Wifi"]);
  assert.deepEqual(wanted.slice(0, 2).map((row) => row.name).sort(), ["Pool", "Wifi"]);
  assert.equal(getAmenityRows([{ amenities: villa }]).length, 5); // after two were removed
});

test("prices and other facts next to the AI's text come from our data", () => {
  const place = { perNight: 245, nights: 2, total: 530, rating: 4.9, guests: 8, isFree: true };
  assert.deepEqual(getAskedFacts(place, ["guests", "price"]), ["$245 a night", "Room for 8 guests"]);
  assert.deepEqual(getAskedFacts(place, ["total", "rating", "dates"]), ["$530 for 2 nights", "Rated 4.90", "Free on your dates"]);
  assert.deepEqual(getAskedFacts({ ...place, nights: 0 }, ["price", "total"]), ["$245 a night"]);
  assert.deepEqual(getAskedFacts(place, []), []);
  const verdict = readVerdict({ best: "lake", notes, wanted: [], asked: ["price", "secret"] }, places, 0);
  assert.deepEqual(verdict.asked, ["price"]);
});

test("a taken place is not the best one while a free one has room", () => {
  const read = (best, free) => readVerdict({ best, notes, wanted: [] }, places.map((place) => ({ ...place, freeOnTheirDates: free.includes(place.id) })), 4);
  assert.equal(read("lake", ["valley"]), null);
  assert.equal(read("valley", ["valley"]).bestId, "valley");
  assert.equal(read("lake", ["hill"]).bestId, "lake"); // the free one is too small
  assert.equal(read("lake", []).bestId, "lake");
});

test("the best place always has room for everyone", () => {
  const read = (best, people, guests = 0) => readVerdict({ best, notes, wanted: [], people }, places, guests);
  assert.equal(read("valley", 5).bestId, "valley");
  assert.equal(read("hill", 5), null); // too small, while others are not
  assert.equal(read("hill", 0, 5), null); // the number from the search
  assert.equal(read("hill", 2, 5).bestId, "hill"); // the guest wrote another number
  assert.equal(read("lake", 9).bestId, ""); // nothing is large enough
});

test("refuses an answer that is about other places or has a gap", () => {
  assert.equal(readVerdict({ best: "castle", notes, wanted: [] }, places, 0), null);
  assert.equal(readVerdict({ best: "lake", notes: notes.slice(1), wanted: [] }, places, 0), null);
  assert.equal(readVerdict({ best: "lake", notes: "text", wanted: [] }, places, 0), null);
  assert.equal(readVerdict({ best: "lake", notes: [...notes.slice(1), { place: "lake", text: " " }], wanted: [] }, places, 0), null);
  assert.equal(readVerdict({}, places, 0), null);
});
