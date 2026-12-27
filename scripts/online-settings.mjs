// Copies the settings from .env.local to Vercel, for the site that is online. Run it with the
// address of that site: npm run online-settings -- https://your-site.vercel.app
// The settings go straight from this computer to Vercel. This only prints their names.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const address = URL.parse(process.argv[2] ?? "");
if (address?.protocol !== "https:") {
  console.error("Add the address of your site, such as: npm run online-settings -- https://your-site.vercel.app");
  process.exit(1);
}

// Vercel's own tool adds names that start with VERCEL_ to .env.local. Vercel sets those itself.
const settings = Object.entries(parseEnv(readFileSync(".env.local", "utf8"))).filter(
  ([name, value]) => value && !name.startsWith("VERCEL_"),
);
const online = {
  CRON_SECRET: randomBytes(32).toString("hex"), // lets Vercel start the daily check
  ...Object.fromEntries(settings),
  SITE_URL: address.origin,
};

const lines = Object.entries(online).map(([name, value]) => `${name}=${value}\n`);
const { status } = spawnSync("npx vercel@latest env set --file - --environment production --force", {
  input: lines.join(""),
  stdio: ["pipe", "inherit", "inherit"],
  shell: true, // Windows needs this to find npx
});
if (status !== 0) {
  console.error("Vercel didn't take the settings. Nothing on your computer changed.");
  process.exit(1);
}
console.log(`Sent to Vercel: ${Object.keys(online).join(", ")}`);
