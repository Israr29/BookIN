// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { hidePrivate } from "../lib/hide-private.ts";

test("keeps the reason and hides everything private", () => {
  assert.equal(hidePrivate({ code: "PGRST202", message: "Function not found" }), "PGRST202 Function not found");
  assert.equal(hidePrivate(new Error("Mail to sam@example.com failed")), "Mail to ... failed");
  assert.equal(hidePrivate(new Error("Card 4242424242424242 refused")), "Card ... refused");
  assert.equal(hidePrivate(new Error("Bad key sb_secret_abcdefghijklmnop12345")), "Bad key ...");
  assert.equal(hidePrivate(new Error("GET https://x.supabase.co/rest?email=a failed")), "GET ... failed");
  assert.equal(hidePrivate(undefined), "unknown");
  assert.equal(hidePrivate({ message: { secret: 1 } }), "unknown");
  assert.equal(hidePrivate(new Error("a ".repeat(400))).length, 300);
});
