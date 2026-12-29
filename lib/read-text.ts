// Reads the text of a request, but never more than "most" bytes. The sender says in a header
// how large it is, but that can be missing or wrong, so we count while it comes in.
// Returns null when it is too big.
export async function readText(request: Request, most: number) {
  if (Number(request.headers.get("content-length") ?? 0) > most) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(parts).toString("utf8");
    size += value.byteLength;
    if (size > most) {
      await reader.cancel().catch(() => {}); // we don't want the rest
      return null;
    }
    parts.push(value);
  }
}
