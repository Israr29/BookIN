// Turns an error into a short text that is safe to write down. Everything that looks like
// an email address, a link, a long number, an id or a key becomes "...".
export function hidePrivate(error: unknown) {
  const { message, code } = (typeof error === "object" && error !== null ? error : { message: error }) as {
    message?: unknown;
    code?: unknown;
  };
  const text = [code, message].filter((part) => part && ["string", "number"].includes(typeof part)).join(" ");
  return text.replace(/\S*(@|:\/\/|\d{6}|[\w-]{24})\S*/g, "...").slice(0, 300) || "unknown";
}
