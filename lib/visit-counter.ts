// Ahrefs counts the visits (components/visit-counter.tsx). By itself its script sends the full
// address of every page, also when that has dates, guests or a booking number in it. These
// functions sit in between: they stop everything on private pages, and take the private
// parts out of the rest.

const counterHost = "analytics.ahrefs.com";

const publicPages = ["/", "/homes", "/hotels", "/search", "/privacy", "/terms", "/cookies", "/cancellation"];

// Everything that isn't on this list is private, so a new page is never counted by accident.
export const isPublicPage = (path: string) =>
  publicPages.includes(path) || /^\/(homes|hotels)\/[a-z0-9-]{1,100}$/.test(path);

function cleanAddress(address: string, site: string) {
  const [page] = address.split(/[?#]/); // no dates, guests, search words or codes
  const path = page.startsWith(site) ? page.slice(site.length) || "/" : page;
  if (!path.startsWith("/")) return page; // another website, such as the one they came from
  return isPublicPage(path) ? page : `${page.startsWith(site) ? site : ""}/private`;
}

// Takes a text that is about to be sent and cleans every address in it. Returns null when it
// still could hold something private: then nothing is sent at all.
export function cleanReport(text: string, site: string) {
  const cleaned = text
    .replaceAll("\\/", "/") // some programs write "/" as "\/", and both mean the same in JSON
    .replace(/https?:\/\/[^\s"'\\<>]+/g, (address) => cleanAddress(address, site))
    .replace(/(["'])(\/[^\s"'\\<>]*)\1/g, (_, quote, path) => `${quote}${cleanAddress(path, site)}${quote}`);
  const isUnclear = /https?%3A|[?&](from|to|adults|children|infants|room|code|where|next|token|trip)=/i.test(cleaned);
  return isUnclear ? null : cleaned;
}

const isCounter = (url: unknown) => URL.parse(String(url), location.href)?.hostname === counterHost;

async function readBody(body: unknown) {
  if (typeof body === "string") return body;
  if (body instanceof Blob) return body.text();
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return new TextDecoder().decode(body as ArrayBuffer);
  return null; // something we can't look into
}

let isGuarded = false;

// Watches the three ways in which a script can send something. Requests to other addresses
// go on untouched.
export function guardCounter() {
  if (isGuarded) return;
  isGuarded = true;
  const isPrivateNow = () => !isPublicPage(location.pathname);

  const send = window.fetch.bind(window);
  window.fetch = async (input, options) => {
    const url = input instanceof Request ? input.url : input;
    if (!isCounter(url)) return send(input, options);
    const nothing = new Response(null, { status: 204 });
    if (isPrivateNow() || input instanceof Request || String(url).includes("?")) return nothing;
    if (!options?.body) return send(input, options);
    const text = await readBody(options.body);
    const body = text === null ? null : cleanReport(text, location.origin);
    return body === null ? nothing : send(input, { ...options, body });
  };

  const beacon = navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = (url, data) => {
    if (!isCounter(url)) return beacon(url, data);
    if (isPrivateNow() || String(url).includes("?")) return true;
    const pass = (text: string | null) => {
      const body = text === null ? null : cleanReport(text, location.origin);
      return body === null || beacon(url, data instanceof Blob ? new Blob([body], { type: data.type }) : body);
    };
    if (typeof data === "string") return pass(data);
    if (data) readBody(data).then(pass);
    return true;
  };

  const { open, send: sendOld } = XMLHttpRequest.prototype;
  const watched = new WeakSet<XMLHttpRequest>();
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...values: unknown[]) {
    if (isCounter(values[1])) watched.add(this);
    else watched.delete(this);
    return (open as (...all: unknown[]) => void).apply(this, values);
  } as typeof open;
  XMLHttpRequest.prototype.send = function (body) {
    if (!watched.has(this)) return sendOld.call(this, body);
    const text = typeof body === "string" && !isPrivateNow() ? cleanReport(body, location.origin) : null;
    if (text !== null) sendOld.call(this, text);
  };
}
