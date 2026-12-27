import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { setTimeout as wait } from "node:timers/promises";

import { siteUrl } from "@/lib/supabase";
import type { Trip } from "@/types";

// Everything we ask Safepay, the payment company. Guests type their card on
// Safepay's own page, so card numbers never reach our server or database.

// The sandbox is Safepay's practice system. BookIN is a learning project, so
// this address is fixed: no setting can make it charge real money.
const host = "https://sandbox.api.getsafepay.com";

const publicKey = process.env.SAFEPAY_PUBLIC_KEY ?? "";
const secretKey = process.env.SAFEPAY_SECRET_KEY ?? "";
const webhookSecret = process.env.SAFEPAY_WEBHOOK_SECRET ?? "";
export const isSafepayReady = publicKey !== "" && secretKey !== "";

const currency = "USD";
const toCents = (dollars: number) => dollars * 100; // Safepay counts in cents

class SafepayError extends Error {
  constructor(
    readonly status: number,
    reason = "",
  ) {
    super(`Safepay answered with ${status}. ${reason}`.trim());
  }
}

// Why Safepay said no, for our own log. Leaves out everything that could be a
// key, an id, an email or a card number.
async function readReason(response: Response) {
  const answer = await response.json().catch(() => null);
  const { errors, message } = answer?.status ?? {};
  return [errors, message]
    .flat()
    .filter((part) => typeof part === "string")
    .join(" ")
    .replace(/\S*(@|\d{4}|[\w-]{20})\S*/g, "...")
    .slice(0, 150);
}

// Node.js gives up on a connection after a quarter of a second and tries the next address.
// That is too short on slow internet.
setDefaultAutoSelectFamilyAttemptTimeout(3000);

type Cause = { code?: string; syscall?: string; errors?: Cause[] };

// Tries again when the internet was gone for a moment. It only does so when the connection
// was never made, so Safepay can't get the same question twice.
async function connect(url: string, options: RequestInit) {
  for (let tries = 1; ; tries++) {
    try {
      return await fetch(url, { ...options, signal: AbortSignal.timeout(15_000) });
    } catch (error) {
      const cause = (error as Error).cause as Cause | undefined;
      const wasNeverMade =
        ["ENOTFOUND", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"].includes(cause?.code ?? "") ||
        [cause, ...(cause?.errors ?? [])].some((part) => part?.syscall === "connect");
      if (!wasNeverMade || tries === 3) throw new Error(`Safepay can't be reached (${cause?.code ?? "no answer"}).`);
      await wait(tries * 700);
    }
  }
}

async function ask<T>(path: string, body?: object): Promise<T> {
  if (!isSafepayReady) throw new Error("The Safepay keys are missing in .env.local.");
  const response = await connect(`${host}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-SFPY-MERCHANT-SECRET": secretKey },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) throw new SafepayError(response.status, await readReason(response));
  return (await response.json()).data;
}

// Makes the payment page for one booking.
export async function openPayment(trip: Trip) {
  const session = await ask<{ tracker: { token: string } }>("/order/payments/v3/", {
    merchant_api_key: publicKey,
    intent: "CYBERSOURCE", // card payments
    mode: "payment",
    currency,
    amount: toCents(trip.total),
    metadata: { source: "hosted", order_id: trip.id },
  });
  const tracker = session.tracker.token;
  // A pass for this guest's browser. It ends after an hour.
  const pass = await ask<string>("/client/passport/v1/token", {});

  const page = new URL("/embedded/", host);
  page.search = new URLSearchParams({
    environment: "sandbox",
    source: "hosted",
    tracker,
    tbt: pass,
    // Safepay adds its own "?..." to these, so ours must not have one.
    redirect_url: `${siteUrl}/book/paid/${trip.id}`,
    cancel_url: `${siteUrl}/book/back/${trip.id}`,
  }).toString();
  return { tracker, url: page.href };
}

type Money = { amount: number; currency: string };
type Report = {
  state: string;
  purchase_totals?: { quote_amount?: Money; base_amount?: Money };
  charge?: { token?: string };
  attempts?: { authorization?: { token?: string } }[];
};

const returnedStates = ["TRACKER_REFUNDED", "TRACKER_REVERSED", "TRACKER_VOIDED"];
const closedStates = ["TRACKER_CANCELLED", "TRACKER_EXPIRED"];

// Asks Safepay itself what happened to a payment. We never trust the browser
// or a message for this. Returns null when Safepay doesn't know the payment,
// for example after the keys were changed to another account.
export async function getPayment(trip: Trip) {
  let report: Report;
  try {
    const data = await ask<Report & { tracker?: Report }>(
      `/reporter/api/v1/payments/${encodeURIComponent(trip.tracker ?? "")}`,
    );
    report = data.tracker?.state ? data.tracker : data; // Safepay's guide shows both shapes
  } catch (error) {
    if (error instanceof SafepayError && error.status === 404) return null;
    throw error;
  }

  const isPaid = report.state === "TRACKER_ENDED";
  if (isPaid) {
    const { quote_amount, base_amount } = report.purchase_totals ?? {};
    const isRightAmount = [quote_amount, base_amount].some(
      (money) => money?.amount === toCents(trip.total) && money.currency === currency,
    );
    if (!isRightAmount) throw new Error("The paid amount doesn't match the booking.");
  }
  return {
    isPaid,
    isReturned: returnedStates.includes(report.state),
    isClosed: closedStates.includes(report.state),
    charge: report.charge?.token ?? trip.tracker,
    authorization: report.attempts?.findLast((attempt) => attempt.authorization?.token)?.authorization?.token,
  };
}

// Gives all the money back. It looks first, so running it twice is safe.
export async function giveMoneyBack(trip: Trip) {
  const payment = await getPayment(trip);
  if (payment?.isReturned) return;
  if (!payment?.isPaid) throw new Error("There is no payment to give back.");

  // Safepay settles payments at 1 PM each day. After that they can be refunded.
  // Before that they are undone instead: a "void" when the card was already
  // charged, a "reversal" when the money was only set aside.
  const { authorization } = payment;
  const ways: [string, object][] = [
    ["refund", { amount: toCents(trip.total), currency }],
    ["void", { kind: "VOID_PAYMENT" }],
    ["void", { kind: "VOID_CAPTURE" }],
    ...(authorization ? [["reversal", { authorization }] as [string, object]] : []),
  ];
  const problems: string[] = [];
  for (const [way, body] of ways) {
    try {
      await ask(`/order/payments/v3/${encodeURIComponent(trip.tracker ?? "")}/${way}`, body);
    } catch (error) {
      // Only a clear "no" from Safepay lets us try the next way. After a lost
      // connection the money may be on its way, so we stop and look again later.
      if (!(error instanceof SafepayError) || error.status >= 500) throw error;
      problems.push(`${way}: ${error.message}`);
      continue;
    }
    if ((await getPayment(trip))?.isReturned) return;
    throw new Error(`Safepay accepted the ${way} but hasn't finished it yet.`);
  }
  throw new Error(`The refund has to wait. ${problems.join(" ")}`);
}

// Reads a message from Safepay and checks its signature. Returns the payment it
// is about, or null when somebody else sent it. The guide doesn't say exactly
// which part is signed, so we allow the whole message or its "data".
export function readMessage(text: string, signature: string) {
  if (!webhookSecret) return null;
  let message: { data?: { tracker?: unknown } };
  try {
    message = JSON.parse(text);
  } catch {
    return null;
  }
  const isSigned = [text, JSON.stringify(message?.data ?? null)].some((part) => {
    const expected = Buffer.from(createHmac("sha512", webhookSecret).update(part).digest("hex"));
    const given = Buffer.from(signature.toLowerCase());
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  const tracker = message?.data?.tracker;
  return isSigned && typeof tracker === "string" ? tracker : null;
}
