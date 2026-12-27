import assert from "node:assert/strict";
import { test } from "node:test";

import { writeReceiptEmail } from "../lib/receipt-email.ts";

const receipt = {
  number: "31C7B933",
  guest: { name: '<img src="x">', email: "guest@example.com" },
  bookedOn: "Thu, Dec 24, 2026",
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
