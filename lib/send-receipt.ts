import "server-only";

import path from "node:path";
import { createTransport } from "nodemailer";

import { makeReceiptFile } from "@/components/receipt-pdf";
import { loadPlacesById } from "@/lib/places";
import { reportProblem } from "@/lib/problems";
import { getReceipt } from "@/lib/receipt";
import { logoId, writeReceiptEmail } from "@/lib/receipt-email";
import { adminDatabase, siteUrl } from "@/lib/supabase";
import type { Trip } from "@/types";

// Emails the guest after they book or cancel. The PDF receipt is attached.

const user = process.env.EMAIL_USER ?? "";
const password = (process.env.EMAIL_PASSWORD ?? "").replace(/\s/g, ""); // Google shows it with spaces
export const isEmailReady = user !== "" && password !== "";

const mailer = createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port: 465,
  secure: true, // always encrypted
  auth: { user, pass: password },
  connectionTimeout: 10_000,
  socketTimeout: 20_000,
});

const patience = 10; // minutes. Sending takes seconds, so after this the other try has stopped

// Each trip gets each email once, even when two pages load at the same time or a server stops
// halfway:
// 1. We write down that we start. Only one try at a time gets the row back.
// 2. We send it.
// 3. Only when Gmail has taken it, we write down that it is sent.
// If the server stops in between, the next visit or the daily check tries again.
export async function sendTripEmail(trip: Trip) {
  if (!isEmailReady || !adminDatabase) return;
  const kind = trip.status === "confirmed" ? "receipt" : "cancel";
  if (!(await startEmail(trip, kind))) return;

  try {
    // The address comes from the guest's login, never from the browser.
    const { data } = await adminDatabase.auth.admin.getUserById(trip.userId);
    const [listing] = await loadPlacesById([trip.listingId]);
    const email = data.user?.email;
    if (!email || !listing) throw new Error("The guest or the place is missing.");

    const name = String(data.user?.user_metadata.name || email.split("@")[0]);
    const receipt = getReceipt(trip, listing, { name, email }, siteUrl);
    await mailer.sendMail({
      from: { name: "BookIN", address: user },
      to: email,
      // The same id every time. If an email ever goes out twice, email apps can tell.
      messageId: `<${kind}-${trip.id}@bookin>`,
      ...writeReceiptEmail(receipt),
      attachments: [
        await makeReceiptFile(receipt),
        { filename: "logo.png", path: path.join(process.cwd(), "public/brand/logo.png"), cid: logoId },
      ],
    });
  } catch (error) {
    // Only the kind of problem, because the full message can hold the address.
    const code = error instanceof Error && "code" in error ? error.code : "unknown";
    reportProblem("Could not send a trip email", { code });
    await writeTimes(trip, { [`${kind}_started_at`]: null }, { [`${kind}_sent_at`]: null }); // tries again on the next visit
    return;
  }
  const now = new Date().toISOString();
  await writeTimes(trip, { [`${kind}_sent_at`]: now }, { [`${kind}_sent_at`]: now });
}

type Kind = "receipt" | "cancel";

// Supabase answers with these when a column isn't there yet.
const isMissingColumn = (error: { code: string } | null) => ["PGRST204", "42703"].includes(error?.code ?? "");

// Returns true when it is our turn to send this email.
async function startEmail(trip: Trip, kind: Kind) {
  const [sent, started] = [`${kind}_sent_at`, `${kind}_started_at`];
  const now = new Date();
  const write = (column: string) =>
    adminDatabase!
      .from("bookings")
      .update({ [column]: now.toISOString() })
      .eq("id", trip.id)
      .eq("status", trip.status)
      .is(sent, null);

  // Nobody has started yet. Two questions instead of one with "or", because Supabase checks an
  // "or" again after the change, and then the row doesn't fit it anymore.
  let { data, error } = await write(started).is(started, null).select("id");
  if (!error && data?.length === 0) {
    // Someone started, but so long ago that they must have stopped.
    const before = new Date(now.getTime() - patience * 60_000).toISOString();
    ({ data, error } = await write(started).lt(started, before).select("id"));
  }
  if (isMissingColumn(error)) {
    // Until the newest supabase/bookings.sql has been run there is only "sent", so we write
    // that down before sending. Then a server that stops halfway loses the email.
    ({ data, error } = await write(sent).select("id"));
  }
  if (error) reportProblem("Could not start a trip email", error);
  return Boolean(data?.length);
}

type Times = Record<string, string | null>;

async function writeTimes(trip: Trip, times: Times, oldTimes: Times) {
  const bookings = adminDatabase!.from("bookings");
  let { error } = await bookings.update(times).eq("id", trip.id);
  if (isMissingColumn(error)) ({ error } = await bookings.update(oldTimes).eq("id", trip.id));
  if (error) reportProblem("Could not save when a trip email was sent", error);
}
