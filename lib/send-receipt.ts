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

export async function sendTripEmail(trip: Trip) {
  if (!isEmailReady || !adminDatabase) return;
  const bookings = adminDatabase.from("bookings");
  const column = trip.status === "confirmed" ? "receipt_sent_at" : "cancel_sent_at";

  // Marks the email as sent before sending it. When two pages load at the
  // same time, only one of them gets the row back, so only one email goes out.
  const { data: mine, error } = await bookings
    .update({ [column]: new Date().toISOString() })
    .eq("id", trip.id)
    .eq("status", trip.status)
    .is(column, null)
    .select("id");
  if (error) return reportProblem("Could not mark an email as sent", error);
  if (mine.length === 0) return;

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
    await bookings.update({ [column]: null }).eq("id", trip.id); // tries again on the next visit
  }
}
