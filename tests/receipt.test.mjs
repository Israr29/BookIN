import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Node doesn't know that "@/" means this project's folder, so we tell it.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context),
});
const { writeReceiptEmail } = await import("../lib/receipt-email.ts");
const { getReceipt } = await import("../lib/receipt.ts");

const receipt = {
  number: "31C7B933",
  guest: { name: '<img src="x">', email: "guest@example.com" },
  paidOn: "Thu, Dec 24, 2026",
  place: "Villa in Rawalpindi",
  city: "Rawalpindi",
  location: "Rawalpindi, Pakistan",
  photo: { id: "photo-1", alt: 'A "big" villa' },
  checkIn: { day: "Mon, Dec 28, 2026", time: "After 3:00 PM" },
  checkOut: { day: "Wed, Dec 30, 2026", time: "Before 11:00 AM" },
  facts: [{ label: "Booking number", value: "31C7B933" }],
  lines: [{ label: "$210 x 2 nights", amount: "$420.00" }],
  total: "$460.00",
  cancelText: "",
  tripUrl: "http://localhost:3000/trips/1",
  listingUrl: "http://localhost:3000/homes/1",
};

test("a guest's name can't add HTML to the email", () => {
  assert.ok(!writeReceiptEmail(receipt).html.includes("<img src=\"x\">"));
});

test("the HTML and the plain text show the same total and booking number", () => {
  const { html, text } = writeReceiptEmail(receipt);
  for (const part of ["$460.00", "31C7B933"]) assert.ok(html.includes(part) && text.includes(part));
});

test("a cancelled trip never says booked, and only a real refund says refunded", () => {
  const waiting = writeReceiptEmail({ ...receipt, isCancelled: true, isRefunded: false });
  const refunded = writeReceiptEmail({ ...receipt, isCancelled: true, isRefunded: true });
  for (const { subject, html, text } of [waiting, refunded]) {
    assert.ok(subject.includes("cancelled") && !/is booked/i.test(subject + html + text));
  }
  assert.ok(!waiting.text.includes("Refunded") && waiting.text.includes("on its way back"));
  assert.ok(refunded.text.includes("Refunded to your card: -$460.00"));
});

test("the subject says that it is a test", () => {
  for (const change of [{}, { isCancelled: true }, { isCancelled: true, isRefunded: true }]) {
    const { subject, text } = writeReceiptEmail({ ...receipt, ...change });
    assert.ok(subject.startsWith("[TEST]"), subject);
    assert.match(text, /no real money/i);
  }
});

const trip = {
  id: "31c7b933-0000-4000-8000-000000000001", status: "confirmed", listingId: "h", roomId: null, from: "2027-01-10", to: "2027-01-12",
  adults: 2, children: 0, infants: 0, pricePerNight: 210, cleaningFee: 40, discountCode: null, discount: 0, total: 460,
  createdAt: "2026-12-24T23:58:00Z", paidAt: "2026-12-25T00:03:00Z", refundedAt: null,
  booked: { type: "home", title: "Old title", city: "Rawalpindi", country: "Pakistan", propertyType: "Villa", photo: { id: "old", alt: "" }, room: null },
};
const listing = { type: "home", id: "h", propertyType: "House", title: "New title", city: "Islamabad", country: "Pakistan", photos: [{ id: "new", alt: "" }] };
const guest = { name: "Sam", email: "sam@example.com" };

test("a receipt keeps the payment day and the place as it was booked", () => {
  const now = getReceipt(trip, listing, guest, "");
  assert.equal(now.paidOn, "Fri, Dec 25, 2026"); // booked before midnight, paid after it
  assert.deepEqual([now.place, now.location, now.photo.id], ["Villa in Rawalpindi", "Rawalpindi, Pakistan", "old"]);
  // Bookings from before we saved this.
  const older = getReceipt({ ...trip, paidAt: null, booked: null }, listing, guest, "");
  assert.equal(older.paidOn, "Thu, Dec 24, 2026");
  assert.deepEqual([older.place, older.photo.id], ["House in Islamabad", "new"]);
});
