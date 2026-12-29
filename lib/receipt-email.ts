import type { Receipt } from "@/lib/receipt";

// Writes the email for a booked or a cancelled trip. Email apps only understand old, simple HTML, so
// this uses tables and puts the styles on each part instead of Tailwind.

const font = "font-family:Figtree,'Helvetica Neue',Helvetica,Arial,sans-serif";
const dark = "#222222";
const gray = "#6c6c6c";
const line = "1px solid #dddddd";
const brand = "#0f766e"; // --primary in app/globals.css

export const logoId = "bookin-logo"; // the logo travels inside the email

// Names are typed by people. This stops one from adding its own HTML.
const safe = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const row = (label: string, value: string, style = "") => `
  <tr>
    <td style="padding:7px 16px 7px 0;color:${gray};vertical-align:top;${style}">${safe(label)}</td>
    <td align="right" style="padding:7px 0;vertical-align:top;${style}">${safe(value)}</td>
  </tr>`;

const title = (text: string) =>
  `<h2 style="margin:0 0 8px;font-size:18px;line-height:24px;font-weight:600">${text}</h2>`;

const section = (content: string) => `
  <tr><td class="side" style="padding:0 40px"><div style="border-top:${line};padding:24px 0">${content}</div></td></tr>`;

const table = (rows: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:22px">${rows}</table>`;

const stayBox = (label: string, { day, time }: Receipt["checkIn"]) => `
  <p style="margin:0;font-size:13px;line-height:20px;color:${gray}">${label}</p>
  <p style="margin:0;font-size:16px;line-height:24px;font-weight:600">${safe(day)}</p>
  <p style="margin:0;font-size:14px;line-height:20px;color:${gray}">${safe(time)}</p>`;

export function writeReceiptEmail(receipt: Receipt) {
  const { guest, place, location, photo, checkIn, checkOut, facts, lines, total } = receipt;
  const state = receipt.isCancelled ? "cancelled" : "booked";
  const subject = `[TEST] Your trip to ${receipt.city} is ${state} (${receipt.number})`;
  const badge = "Test booking. No real money moved, and nobody is expecting you at this place.";
  let intro = `Thank you, ${guest.name}. Your test payment went through, so your practice trip to ${receipt.city} is booked.`;
  if (receipt.isRefunded) {
    intro = `Hi ${guest.name}, your trip is cancelled and the test payment of ${total} was sent back. No real money moved, so nothing shows up at your bank.`;
  } else if (receipt.isCancelled) {
    intro = `Hi ${guest.name}, your trip is cancelled. The test payment of ${total} is on its way back. This can take until tomorrow. Open your trip to check.`;
  }
  const refund = receipt.isRefunded ? [{ label: "Refunded to your card", amount: `-${total}` }] : [];
  const payment = `Paid by card through Safepay on ${receipt.paidOn}. This was a test payment, so no real money was charged.`;
  const about = `BookIN sent this to ${guest.email} because you booked a trip with this account. BookIN is a learning project with sample listings.`;
  const photoUrl = `https://images.unsplash.com/${photo.id}?fm=jpg&fit=crop&w=1120&h=560&q=75`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <meta name="color-scheme" content="light">
  <title>${safe(subject)}</title>
  <style>@media (max-width:480px) { .side { padding-left:24px !important; padding-right:24px !important } }</style>
</head>
<body style="margin:0;background:#f7f7f7;color:${dark};${font}">
  <div style="display:none;max-height:0;overflow:hidden">${safe(`Test booking. ${place}, ${checkIn.day} to ${checkOut.day}. Total ${receipt.isRefunded ? "refunded" : "paid"}: ${total}.`)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;${font};color:${dark}">
    <tr><td align="center" style="padding:32px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:${line};border-radius:16px;text-align:left">
        <tr><td class="side" style="padding:28px 40px 0">
          <img src="cid:${logoId}" width="145" height="34" alt="BookIN" style="display:block;border:0;font-size:26px;font-weight:700;color:${brand}">
        </td></tr>
        <tr><td class="side" style="padding:24px 40px">
          <p style="margin:0 0 16px;padding:10px 14px;background:#fff4d6;border:1px solid #e8c766;border-radius:10px;font-size:14px;line-height:20px;font-weight:600">${safe(badge)}</p>
          <h1 style="margin:0;font-size:28px;line-height:34px;font-weight:600;letter-spacing:-0.02em">Your trip is ${state}</h1>
          <p style="margin:10px 0 0;font-size:16px;line-height:24px;color:${gray}">${safe(intro)}</p>
        </td></tr>
        <tr><td class="side" style="padding:0 40px 24px">
          <a href="${safe(receipt.listingUrl)}" style="color:${dark};text-decoration:none">
            <img src="${safe(photoUrl)}" width="520" alt="${safe(photo.alt)}" style="display:block;width:100%;height:auto;border:0;border-radius:12px;background:#f7f7f7">
            <span style="display:block;margin-top:16px;font-size:18px;line-height:24px;font-weight:600">${safe(place)}</span>
          </a>
          <span style="font-size:15px;line-height:22px;color:${gray}">${safe(location)}</span>
        </td></tr>
        ${section(`
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td width="50%" style="vertical-align:top">${stayBox("Check-in", checkIn)}</td>
            <td width="50%" style="vertical-align:top;border-left:${line};padding-left:24px">${stayBox("Checkout", checkOut)}</td>
          </tr></table>`)}
        ${section(table(facts.map(({ label, value }) => row(label, value)).join("")))}
        ${section(`
          ${title("Receipt")}
          ${table(
            lines.map(({ label, amount }) => row(label, amount)).join("") +
              row("Total paid (USD, test)", total, `padding-top:14px;font-size:16px;font-weight:600;color:${dark}`) +
              refund.map(({ label, amount }) => row(label, amount)).join(""),
          )}
          <p style="margin:12px 0 0;font-size:14px;line-height:20px;color:${gray}">${safe(payment)} A PDF copy is attached.</p>`)}
        ${section(`
          ${title("Cancellation")}
          <p style="margin:0 0 24px;font-size:15px;line-height:22px;color:${gray}">${safe(receipt.cancelText)}</p>
          <a href="${safe(receipt.tripUrl)}" style="display:inline-block;background:${brand};color:#ffffff;font-size:16px;line-height:24px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:999px">View your trip</a>`)}
      </table>
      <p style="max-width:520px;margin:20px auto 0;font-size:12px;line-height:18px;color:${gray}">${safe(about)}</p>
    </td></tr>
  </table>
</body>
</html>`;

  // Some email apps show only text. It says the same as the HTML.
  const text = [
    "BookIN",
    badge,
    "",
    `YOUR TRIP IS ${state.toUpperCase()}`,
    intro,
    "",
    `${place}, ${location}`,
    `Check-in: ${checkIn.day}. ${checkIn.time}`,
    `Checkout: ${checkOut.day}. ${checkOut.time}`,
    ...facts.map(({ label, value }) => `${label}: ${value}`),
    "",
    "RECEIPT",
    ...lines.map(({ label, amount }) => `${label}: ${amount}`),
    `Total paid (USD, test): ${total}`,
    ...refund.map(({ label, amount }) => `${label}: ${amount}`),
    payment,
    "",
    "CANCELLATION",
    receipt.cancelText,
    "",
    `View your trip: ${receipt.tripUrl}`,
    "",
    about,
  ].join("\n");

  return { subject, html, text };
}
