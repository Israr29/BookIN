// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { canPickDay, countFreeRooms, findRoom, getCancelDay, getPrice, isFree, getDiscount, getDateProblem } from "../lib/booking.ts";

const home = {
  type: "home",
  pricePerNight: 100,
  cleaningFee: 30,
  booked: [{ from: "2027-01-10", to: "2027-01-14" }],
};
const hotel = {
  type: "hotel",
  rooms: [
    { id: "small", guests: 2, pricePerNight: 80, roomsLeft: 0 },
    { id: "family", guests: 4, pricePerNight: 150, roomsLeft: 1 },
    { id: "double", guests: 2, pricePerNight: 90, roomsLeft: 3 },
  ],
  booked: [
    { roomId: "family", from: "2027-02-01", to: "2027-02-04" },
    { roomId: "double", from: "2027-03-01", to: "2027-03-03" },
    { roomId: "double", from: "2027-03-03", to: "2027-03-05" },
    { roomId: "double", from: "2027-03-02", to: "2027-03-04" },
  ],
};
const today = "2027-01-01";

test("a stay can end on the day another starts, and start on the day it ends", () => {
  assert.equal(isFree(home, "2027-01-08", "2027-01-10"), true);
  assert.equal(isFree(home, "2027-01-14", "2027-01-16"), true);
});

test("a stay that overlaps a booking is refused", () => {
  assert.equal(isFree(home, "2027-01-08", "2027-01-11"), false);
  assert.equal(isFree(home, "2027-01-13", "2027-01-15"), false);
  assert.equal(isFree(home, "2027-01-05", "2027-01-20"), false);
  assert.equal(isFree(home, "2027-01-11", "2027-01-12"), false);
});

test("check-in can't be in the past or on a booked night", () => {
  assert.equal(canPickDay(home, "2026-12-31", "", today), false);
  assert.equal(canPickDay(home, today, "", today), true);
  assert.equal(canPickDay(home, "2027-01-10", "", today), false);
  assert.equal(canPickDay(home, "2027-01-13", "", today), false);
  assert.equal(canPickDay(home, "2027-01-14", "", today), true);
});

test("checkout can be the day the next guest arrives, but not later", () => {
  assert.equal(canPickDay(home, "2027-01-10", "2027-01-08", today), true);
  assert.equal(canPickDay(home, "2027-01-11", "2027-01-08", today), false);
  assert.equal(canPickDay(home, "2027-01-20", "2027-01-08", today), false);
});

test("the cheapest free room that fits is picked", () => {
  assert.equal(findRoom(hotel, 1).id, "double");
  assert.equal(findRoom(hotel, 3).id, "family");
  assert.equal(findRoom(hotel, 5), undefined);
});

test("the total is nights plus the cleaning fee", () => {
  assert.equal(getPrice(home, 3).total, 330);
  assert.equal(getPrice(hotel, 2, hotel.rooms[1]).total, 300);
});

test("free cancellation ends 5 days before check-in", () => {
  assert.equal(getCancelDay("2027-01-08", today), "2027-01-03");
  assert.equal(getCancelDay("2027-03-03", today), "2027-02-26");
  assert.equal(getCancelDay("2027-01-06", today), today);
  assert.equal(getCancelDay("2027-01-05", today), "");
  assert.equal(getCancelDay("", today), ""); // no dates picked yet
});

test("hotel rooms are counted on the busiest night", () => {
  const double = hotel.rooms[2];
  assert.equal(countFreeRooms(hotel, double, "", ""), 3);
  assert.equal(countFreeRooms(hotel, double, "2027-03-01", "2027-03-02"), 2);
  // Two of the three stays share a night, but never all three.
  assert.equal(countFreeRooms(hotel, double, "2027-03-01", "2027-03-05"), 1);
  assert.equal(countFreeRooms(hotel, double, "2027-03-05", "2027-03-08"), 3);
});

test("a sold out room is not picked on those dates", () => {
  assert.equal(findRoom(hotel, 3, "2027-02-03", "2027-02-05"), undefined);
  assert.equal(findRoom(hotel, 3, "2027-02-04", "2027-02-05").id, "family");
});

test("a discount code takes off whole dollars", () => {
  assert.equal(getDiscount(936, 25), 234);
  assert.equal(getDiscount(150, 25), 38); // 37.50 is rounded up
  assert.equal(getDiscount(1, 90), 1);
  assert.equal(getDiscount(0, 25), 0);
});

test("dates that nobody can book say why", () => {
  assert.equal(getDateProblem("", "", today), "");
  assert.equal(getDateProblem(today, "2027-04-01", today), "");
  assert.match(getDateProblem(today, "2027-04-02", today), /90 nights/);
  assert.match(getDateProblem("2026-12-31", "2027-01-02", today), /have passed/);
  assert.equal(getDateProblem("2028-12-29", "2028-12-31", today), "");
  assert.match(getDateProblem("2028-12-30", "2028-12-31", today), /2 years/);
});
