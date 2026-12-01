import test from "node:test";
import assert from "node:assert/strict";
import { retailerStatement, vendorStatement } from "./statements.js";
import { whatsappUrl } from "./format.js";

test("a vendor bill names the shop and the balance", () => {
  const text = vendorStatement({
    shopName: "Shiv Shakti Fast Food",
    name: "Rajesh Bhai Momos",
    from: "2026-12-01",
    to: "2026-12-01",
    entries: [{ id: "a", date: "2026-12-01", note: "Momos", bill: 300, paid: 100 }],
  });
  assert.match(text, /Shiv Shakti Fast Food/);
  assert.match(text, /Rajesh Bhai Momos/);
  assert.match(text, /Momos/);
  assert.match(text, /300\.00/);
  assert.match(text, /200\.00/);
});

test("a retailer bill lists the day's pieces and kilograms", () => {
  const text = retailerStatement({
    shopName: "Shiv Shakti Fast Food",
    name: "Pravin Bhai",
    from: "2026-12-01",
    to: "2026-12-07",
    language: "gu",
    days: [{
      id: "day",
      date: "2026-12-01",
      bill: 450,
      lines: [{ name: "Dal Samosa", pcs: 12, kg: 1.5 }],
    }],
  });
  assert.match(text, /Shiv Shakti Fast Food/);
  assert.match(text, /Pravin Bhai/);
  assert.match(text, /Dal Samosa: 12 નંગ, 1.5 કિલો/);
  assert.match(text, /ઓર્ડર: 1/);
  assert.match(text, /450\.00/);
});

test("whatsapp opens the saved phone", () => {
  const url = whatsappUrl("Hello", "+91 84509 70882");
  assert.equal(url.startsWith("https://wa.me/918450970882?text="), true);
});
