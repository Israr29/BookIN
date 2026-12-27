import assert from "node:assert/strict";
import { test } from "node:test";

import { isAICountry } from "../lib/ai-countries.ts";

test("the AI works for visitors outside Europe", () => {
  for (const code of ["PK", "US", "AE", "AU", "pk"]) assert.equal(isAICountry(code, true), true, code);
});

test("the AI is off where Google doesn't allow the free plan", () => {
  for (const code of ["DE", "FR", "NL", "SE", "GR", "NO", "IS", "LI", "CH", "GB", "RE", "de"]) {
    assert.equal(isAICountry(code, true), false, code);
  }
});

test("an unknown country turns the AI off online, not on your own computer", () => {
  assert.equal(isAICountry(null, true), false);
  assert.equal(isAICountry("XX", true), false);
  assert.equal(isAICountry("T1", true), false);
  assert.equal(isAICountry(null, false), true);
});
