import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// AES-256-GCM hides the text and also notices if someone changed it.
const method = "aes-256-gcm";
const nonceSize = 12;
const tagSize = 16;

type Key = { id: string; bytes: Buffer };

function readKey(text: string): Key | null {
  const bytes = Buffer.from(text.trim(), "base64");
  if (bytes.length !== 32) return null;
  // A short fingerprint tells us which key locked a value. It can't be turned
  // back into the key.
  return { id: createHash("sha256").update(bytes).digest("hex").slice(0, 12), bytes };
}

// New values are locked with DETAILS_KEY. DETAILS_OLD_KEYS only opens values
// that were locked before the key was changed (npm run change-key).
const currentKey = readKey(process.env.DETAILS_KEY ?? "");
const allKeys = [currentKey, ...(process.env.DETAILS_OLD_KEYS ?? "").split(",").map(readKey)].filter(
  (key) => key !== null,
);

export const isKeyReady = currentKey !== null;

// "place" says whose value it is and which one. It must be the same when
// unlocking, so a locked value copied to another person's row won't open.
export function lock(text: string, place: string) {
  if (!currentKey) throw new Error("DETAILS_KEY is missing. Run: npm run make-key");
  const nonce = randomBytes(nonceSize); // new every time, so equal texts look different
  const cipher = createCipheriv(method, currentKey.bytes, nonce, { authTagLength: tagSize });
  cipher.setAAD(Buffer.from(`v2:${currentKey.id}:${place}`));
  const locked = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const parts = [nonce, cipher.getAuthTag(), locked].map((part) => part.toString("base64url"));
  return ["v2", currentKey.id, ...parts].join(".");
}

// Throws an error when the key is missing or the value was changed.
export function unlock(value: string, place: string) {
  const parts = value.split(".");
  if (parts[0] === "v2" && parts.length === 5) {
    const key = allKeys.find((item) => item.id === parts[1]);
    if (!key) throw new Error("No key for this value");
    return open(key, `v2:${key.id}:${place}`, parts.slice(2));
  }
  if (parts[0] === "v1" && parts.length === 4) {
    // The first version didn't say which key it used, so try each one.
    for (const key of allKeys) {
      try {
        return open(key, place, parts.slice(1));
      } catch {
        // Not this key.
      }
    }
  }
  throw new Error("Could not unlock");
}

// True for values that should be locked again with the current key.
export function isOutdated(value: string) {
  return !value.startsWith(`v2.${currentKey?.id}.`);
}

function open(key: Key, label: string, parts: string[]) {
  const [nonce, tag, locked] = parts.map((part) => Buffer.from(part, "base64url"));
  if (nonce.length !== nonceSize || tag.length !== tagSize) throw new Error("Unknown format");
  const decipher = createDecipheriv(method, key.bytes, nonce, { authTagLength: tagSize });
  decipher.setAAD(Buffer.from(label));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(locked), decipher.final()]).toString("utf8");
}
