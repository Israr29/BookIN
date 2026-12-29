// Small checks for the parts that keep private things private.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";

// Node doesn't know that "@/" means this project's folder, so we tell it.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context),
});

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => void memory.set(key, value),
  removeItem: (key) => void memory.delete(key),
};
beforeEach(() => memory.clear());

const { cleanReport, isPublicPage } = await import("../lib/visit-counter.ts");
const { readText } = await import("../lib/read-text.ts");
const { breakLong } = await import("../lib/break-long.ts");
const chats = await import("../lib/helper-chats.ts");
const welcome = await import("../lib/welcome.ts");

test("private files are left out of GitHub and of Vercel", () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8").split(/\r?\n/).map((line) => line.trim());
  const isPrivate = (line) => /env|npmrc|pem|key|p12|pfx|ppk|credentials|service-account|sql\.gz|dump|sqlite|backups/.test(line) && !/^[#!]/.test(line);
  const github = read(".gitignore").filter(isPrivate).filter((line) => line !== "next-env.d.ts");
  const vercel = read(".vercelignore").filter(isPrivate);
  assert.deepEqual([...new Set(github)].sort(), [...new Set(vercel)].sort());
  for (const name of [".env*", ".envrc", ".npmrc", "*.pem", "*.key", "credentials.json", "/backups"]) assert.ok(vercel.includes(name), name);
});

test("visits are only counted on public pages", () => {
  for (const path of ["/", "/search", "/homes/naran-pine-cabin", "/hotels/gulberg-house-hotel", "/privacy"]) assert.equal(isPublicPage(path), true, path);
  for (const path of ["/trips", "/trips/31c7b933", "/book/naran-pine-cabin", "/profile", "/wishlists", "/reset-password", "/new-page", "/homes/a/b"]) {
    assert.equal(isPublicPage(path), false, path);
  }
});

test("a visit report has no dates, search words or booking numbers", () => {
  const site = "https://bookin.test";
  const report = JSON.stringify({
    url: `${site}/homes/naran-pine-cabin?from=2027-01-10&to=2027-01-12&adults=2#reviews`,
    referrer: `${site}/trips/31c7b933-0000`,
    link: `/book/naran-pine-cabin?code=WINTER25`,
    from_site: "https://www.google.com/search?q=naran",
  });
  const cleaned = JSON.parse(cleanReport(report, site));
  assert.deepEqual(cleaned, {
    url: `${site}/homes/naran-pine-cabin`, referrer: `${site}/private`, link: "/private", from_site: "https://www.google.com/search",
  });
  assert.equal(cleanReport("u=https%3A%2F%2Fbookin.test%2Ftrips%2F31c7", site), null); // can't be sure, so nothing is sent
});

test("a request is cut off when it is too big, whatever its header says", async () => {
  const request = (body, headers) => new Request("https://bookin.test", { method: "POST", body, headers, duplex: "half" });
  assert.equal(await readText(request("سلام"), 100), "سلام");
  assert.equal(await readText(request("x".repeat(101)), 100), null);
  let sent = 0;
  const endless = new ReadableStream({
    pull(controller) {
      sent++;
      controller.enqueue(new Uint8Array(60));
    },
  });
  assert.equal(await readText(request(endless), 100), null); // has no content-length
  assert.ok(sent < 6, `read ${sent} parts`);
});

test("a long email gets its own lines and keeps every letter", () => {
  assert.equal(breakLong("sam@example.com"), "sam@example.com");
  assert.equal(breakLong("a.very.long.name+bookin@example-company.com"), "a.very.long.name+bookin\n@example-company.com");
  const long = `${"w".repeat(64)}@${"m".repeat(60)}.com`;
  assert.equal(breakLong(long).replaceAll("\n", ""), long);
  assert.ok(breakLong(long).split("\n").every((line) => line.length <= 28));
});

test("each account only sees its own chats", () => {
  memory.set("bookin-chats-1", '[{"id":"old"}]'); // from before chats had an owner
  chats.addMessage("sam", "a", { guest: "Secret trip" });
  assert.equal(chats.getChats("sam").length, 1);
  assert.deepEqual(chats.getChats("mia"), []);
  assert.deepEqual(chats.getChats("guest"), []);
  assert.equal(memory.has("bookin-chats-1"), false);
  chats.addMessage("mia", "b", { guest: "Lahore" });
  chats.deleteAllChats("sam");
  chats.addMessage("sam", "a", { reply: { text: "late answer" } }); // the chat is gone, so this is dropped
  assert.deepEqual(chats.getChats("sam"), []);
  assert.equal(chats.getChats("mia").length, 1);
  assert.deepEqual([...memory.keys()], ["bookin-chats-2-mia"]);
});

test("the welcome card stays away for a week and stops saying Merry Christmas", () => {
  assert.equal(welcome.isWelcomeDue(), true);
  const daysAgo = (days) => String(Date.now() - days * 86_400_000);
  memory.set("bookin-welcome", daysAgo(6));
  assert.equal(welcome.isWelcomeDue(), false);
  memory.set("bookin-welcome", daysAgo(8));
  assert.equal(welcome.isWelcomeDue(), true);
  memory.set("bookin-welcome", "broken");
  assert.equal(welcome.isWelcomeDue(), true);
  welcome.rememberWelcome();
  assert.equal(welcome.isWelcomeDue(), false);
  assert.equal(welcome.isChristmas(new Date(2026, 11, 26)), true);
  assert.equal(welcome.isChristmas(new Date(2026, 11, 27)), false);
  assert.equal(welcome.isWinter(new Date(2026, 11, 28)), true);
  assert.equal(welcome.isWinter(new Date(2026, 5, 1)), false);
});
