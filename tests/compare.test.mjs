import assert from "node:assert/strict";
import test from "node:test";

import { getAmenityRows, readVerdict } from "../lib/compare.ts";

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
  });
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
