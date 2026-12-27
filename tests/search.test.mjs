// Run with: npm test
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

import loadImage from "../lib/image-loader.ts";

// Node doesn't know that "@/" means this project's folder, so we tell it.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context),
});
const { readSearch } = await import("../lib/search.ts");

const read = (query) => {
  const params = new URLSearchParams(query);
  return readSearch((name) => params.get(name));
};

test("only real dates in the right order count", () => {
  assert.equal(read("from=2028-02-29&to=2028-03-01").from, "2028-02-29");
  for (const query of ["from=2027-02-30&to=2027-03-05", "from=2027-13-01&to=2027-14-01", "from=2027-03-05&to=2027-03-05", "from=x&to=y"]) {
    assert.deepEqual([read(query).from, read(query).to], ["", ""], query);
  }
});

test("a very long search text is cut", () => {
  assert.equal(read(`where=${"x".repeat(5000)}`).where.length, 100);
  assert.equal(read("where= Oslo ").where, "Oslo");
  assert.equal(read("where=Os%00lo%07").where, "Oslo");
  assert.equal(read("where=کراچی 🏠").where, "کراچی 🏠");
});

test("Unsplash makes the size of a photo that the screen needs", () => {
  const src = "https://images.unsplash.com/photo-1?fm=webp&fit=crop&w=1600&q=75";
  assert.equal(loadImage({ src, width: 640 }), "https://images.unsplash.com/photo-1?fm=webp&fit=crop&w=640&q=50");
  assert.match(loadImage({ src, width: 384 }), /w=384&q=35$/);
  assert.equal(loadImage({ src: "/icons/laurel.webp", width: 96 }), "/icons/laurel.webp?w=96");
});
