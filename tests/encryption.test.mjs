// Run with: npm test
import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import { test } from "node:test";

const keyA = randomBytes(32).toString("base64");
const keyB = randomBytes(32).toString("base64");
let copies = 0;

// Loads a fresh copy of the code with these keys.
async function load(current, old = "") {
  process.env.DETAILS_KEY = current;
  process.env.DETAILS_OLD_KEYS = old;
  return import(`../lib/encryption.ts?copy=${copies++}`);
}

test("locks and unlocks, also with Urdu letters", async () => {
  const { lock, unlock } = await load(keyA);
  for (const text of ["+923001234567", "گلی 5، کراچی", "", "x".repeat(2000)]) {
    assert.equal(unlock(lock(text, "sara:phone"), "sara:phone"), text);
  }
});

test("the locked value doesn't show the text", async () => {
  const { lock } = await load(keyA);
  const value = lock("+923001234567", "sara:phone");
  const decoded = value.split(".").map((part) => Buffer.from(part, "base64url").toString("latin1"));
  assert.ok(![value, ...decoded].some((part) => part.includes("3001234567")));
});

test("10,000 locks never repeat a nonce", async () => {
  const { lock } = await load(keyA);
  const nonces = new Set(Array.from({ length: 10_000 }, () => lock("same", "p").split(".")[2]));
  assert.equal(nonces.size, 10_000);
});

test("a change to any part is noticed", async () => {
  const { lock, unlock } = await load(keyA);
  const parts = lock("+923001234567", "sara:phone").split(".");
  for (const index of parts.keys()) {
    const changed = [...parts];
    changed[index] = (changed[index][0] === "A" ? "B" : "A") + changed[index].slice(1);
    assert.throws(() => unlock(changed.join("."), "sara:phone"), `part ${index}`);
  }
  const shortTag = [...parts];
  shortTag[3] = Buffer.from(parts[3], "base64url").subarray(0, 4).toString("base64url");
  assert.throws(() => unlock(shortTag.join("."), "sara:phone"));
  for (const junk of ["", "v2", "v1...", "v9.a.b.c.d", "+923001234567"]) {
    assert.throws(() => unlock(junk, "sara:phone"));
  }
});

test("a value moved to another person or field won't open", async () => {
  const { lock, unlock } = await load(keyA);
  const value = lock("+923001234567", "sara:phone");
  assert.throws(() => unlock(value, "ali:phone"));
  assert.throws(() => unlock(value, "sara:address"));
});

test("a wrong key can't open anything", async () => {
  const value = (await load(keyA)).lock("secret", "p");
  const other = await load(keyB);
  assert.throws(() => other.unlock(value, "p"));
});

test("after a key change, old values open and are marked as outdated", async () => {
  const value = (await load(keyA)).lock("secret", "p");
  const changed = await load(keyB, keyA);
  assert.equal(changed.unlock(value, "p"), "secret");
  assert.equal(changed.isOutdated(value), true);
  assert.equal(changed.isOutdated(changed.lock("secret", "p")), false);
});

test("values from the first version (v1) still open", async () => {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(keyA, "base64"), nonce);
  cipher.setAAD(Buffer.from("p"));
  const locked = Buffer.concat([cipher.update("secret"), cipher.final()]);
  const value = ["v1", ...[nonce, cipher.getAuthTag(), locked].map((part) => part.toString("base64url"))].join(".");
  for (const code of [await load(keyA), await load(keyB, keyA)]) {
    assert.equal(code.unlock(value, "p"), "secret");
    assert.equal(code.isOutdated(value), true);
  }
});

test("refuses to save without a good key", async () => {
  for (const key of ["", "too-short"]) {
    const { lock, isKeyReady } = await load(key);
    assert.equal(isKeyReady, false);
    assert.throws(() => lock("secret", "p"));
  }
});
