import test from "node:test";
import assert from "node:assert/strict";
import { combineBooks, mergeBooks, retailerTotals } from "../data/retailers.js";

test("the two retailers are always present", () => {
  const book = mergeBooks({}, {});
  assert.deepEqual(
    book.retailers.map((retailer) => retailer.name),
    ["Pravin Bhai", "Manthan Prajapati"],
  );
});

test("retailer phones stay with the two shops", () => {
  const book = mergeBooks({ retailers: [{ id: "pravin-bhai", name: "Pravin Bhai" }] }, {});
  assert.equal(book.retailers.find((retailer) => retailer.id === "pravin-bhai").phone, "+918450970882");
  assert.equal(book.retailers.find((retailer) => retailer.id === "manthan-prajapati").phone, "+918238700513");
});

test("a deleted retailer stays deleted", () => {
  const book = mergeBooks({}, {}, ["manthan-prajapati"], []);
  assert.equal(book.retailers.some((retailer) => retailer.id === "manthan-prajapati"), false);
});

test("the same day from two devices keeps pieces and kilograms", () => {
  const local = {
    retailers: [],
    days: [{
      id: "day-a",
      retailerId: "pravin-bhai",
      date: "2026-12-01",
      bill: 700,
      lines: [{ id: "samosa", itemId: "samosa", name: "Samosa", pcs: 20, kg: 0 }],
    }],
  };
  const remote = {
    retailers: [],
    days: [{
      id: "day-b",
      retailerId: "pravin-bhai",
      date: "2026-12-01",
      bill: 900,
      lines: [
        { id: "samosa", itemId: "samosa", name: "Samosa", pcs: 20, kg: 1.5 },
        { id: "bhajiya", itemId: "bhajiya", name: "Bhajiya", pcs: 0, kg: 3 },
      ],
    }],
  };
  const merged = combineBooks(local, remote);
  assert.equal(merged.days.length, 1);
  assert.equal(merged.days[0].bill, 900);
  assert.equal(merged.days[0].lines.length, 2);
  assert.deepEqual(retailerTotals(merged.days, "pravin-bhai"), { bill: 900, pcs: 20, kg: 4.5 });
});

test("each retailer keeps their own day", () => {
  const merged = combineBooks(
    {
      days: [{ id: "a", retailerId: "pravin-bhai", date: "2026-12-01", bill: 100, lines: [{ name: "Bread", pcs: 4, kg: 0 }] }],
    },
    {
      days: [{ id: "b", retailerId: "manthan-prajapati", date: "2026-12-01", bill: 250, lines: [{ name: "Paneer", pcs: 0, kg: 2 }] }],
    },
  );
  assert.equal(merged.days.length, 2);
  assert.equal(retailerTotals(merged.days).bill, 350);
});
