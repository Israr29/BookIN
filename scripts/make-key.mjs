// Makes the secret key that locks personal details, and saves it in .env.local.
//   npm run make-key     the first time
//   npm run change-key   when the key may have leaked, or once a year
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const file = ".env.local";
const isChange = process.argv.includes("--change");
const text = existsSync(file) ? readFileSync(file, "utf8") : "";

const read = (name) => text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim() ?? "";
const key = read("DETAILS_KEY");
const oldKeys = read("DETAILS_OLD_KEYS").split(",").filter(Boolean);

if (key && !isChange) {
  // A new key alone could not open details that were locked with this one.
  console.log("You already have a key in .env.local. Nothing was changed.");
} else {
  if (key) oldKeys.unshift(key);
  const lines = text.split(/\r?\n/).filter((line) => !/^DETAILS_(OLD_)?KEYS?=/.test(line));
  lines.push(`DETAILS_KEY=${randomBytes(32).toString("base64")}`);
  if (oldKeys.length > 0) lines.push(`DETAILS_OLD_KEYS=${oldKeys.join(",")}`);
  writeFileSync(file, `${lines.join("\n").trim().replace(/\n{3,}/g, "\n\n")}\n`);
  console.log("Done. Your new secret key is saved in .env.local. Never share that file.");
  if (key) console.log("Your old key was kept, because it still opens details saved before today.");
}
