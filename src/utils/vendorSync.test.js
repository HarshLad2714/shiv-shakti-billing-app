import test from "node:test";
import assert from "node:assert/strict";
import { combineLedgers, mergeLedger, vendorTotals } from "../data/vendors.js";

test("the shop vendors are always present", () => {
  const ledger = mergeLedger({}, {});
  assert.deepEqual(
    ledger.vendors.map((vendor) => vendor.name),
    [
      "Dharmesh Bhai Shree Ji Bakery",
      "Sandip Bhai Vegetables",
      "Pravin Bhai Noodles and Raw Material",
      "Jagdamba Bakery Milk and Paneer",
      "Rajesh Bhai Momos",
      "Pack Tamam Cutlery",
    ],
  );
});

test("a vendor without a saved phone keeps the shop number", () => {
  const ledger = mergeLedger({ vendors: [{ id: "pravin-noodles", name: "Pravin Bhai Noodles and Raw Material" }] }, {});
  assert.equal(ledger.vendors.find((vendor) => vendor.id === "pravin-noodles").phone, "+918450970882");
  assert.equal(ledger.vendors.find((vendor) => vendor.id === "dharmesh-shree-ji-bakery").phone, "+919429149998");
  assert.equal(ledger.vendors.find((vendor) => vendor.id === "sandip-vegetables").phone, "+917984822281");
});

test("a deleted default vendor stays deleted", () => {
  const ledger = mergeLedger({}, {}, ["sandip-vegetables"], []);
  assert.equal(ledger.vendors.some((vendor) => vendor.id === "sandip-vegetables"), false);
});

test("bills and payments from two devices stay together", () => {
  const local = {
    vendors: [{ id: "new-dairy", name: "New Dairy" }],
    entries: [{ id: "a", vendorId: "dharmesh-shree-ji-bakery", date: "2026-12-01", note: "bread", bill: 500, paid: 200 }],
    removedVendorIds: [],
    removedEntryIds: [],
  };
  const remote = {
    vendors: [],
    entries: [{ id: "b", vendorId: "jagdamba-milk-paneer", date: "2026-12-01", note: "paneer", bill: 800, paid: 0 }],
    removedVendorIds: [],
    removedEntryIds: [],
  };
  const merged = combineLedgers(local, remote);
  assert.equal(merged.vendors.some((vendor) => vendor.id === "new-dairy"), true);
  assert.equal(merged.entries.length, 2);
  assert.equal(vendorTotals(merged.entries).due, 1100);
});

test("vendor due is the bill minus what was paid", () => {
  const totals = vendorTotals([
    { vendorId: "sandip-vegetables", bill: 1000, paid: 400 },
    { vendorId: "sandip-vegetables", bill: 0, paid: 100 },
    { vendorId: "pravin-noodles", bill: 50, paid: 50 },
  ], "sandip-vegetables");
  assert.deepEqual(totals, { bill: 1000, paid: 500, due: 500 });
});
