import { inr } from "./format.js";
import { vendorTotals } from "../data/vendors.js";
import { retailerTotals } from "../data/retailers.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function prettyDate(key) {
  const [year, month, day] = String(key || "").split("-");
  const name = MONTHS[Number(month) - 1];
  if (!name || !day || !year) return key;
  return `${day} ${name} ${year}`;
}

function rangeLabel(from, to) {
  return from === to ? prettyDate(from) : `${prettyDate(from)} – ${prettyDate(to)}`;
}

export function vendorStatement({ shopName, name, from, to, entries, language = "en" }) {
  const gu = language === "gu";
  const rows = (entries || [])
    .filter((entry) => entry.date >= from && entry.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const totals = vendorTotals(rows);
  const lines = [shopName || "Shiv Shakti Fast Food", name, rangeLabel(from, to), "--------------------------------"];
  if (!rows.length) lines.push(gu ? "આ સમયમાં કોઈ બિલ નથી." : "No bill in this period.");
  rows.forEach((entry) => {
    lines.push(`${prettyDate(entry.date)}${entry.note ? ` · ${entry.note}` : ""}`);
    lines.push(`${gu ? "બિલ" : "Bill"}: ${inr(entry.bill)} · ${gu ? "ચૂકવેલ" : "Paid"}: ${inr(entry.paid)}`);
  });
  lines.push("--------------------------------");
  lines.push(`${gu ? "કુલ બિલ" : "Total bill"}: ${inr(totals.bill)}`);
  lines.push(`${gu ? "કુલ ચૂકવેલ" : "Total paid"}: ${inr(totals.paid)}`);
  lines.push(`${gu ? "આપવાના બાકી" : "To pay"}: ${inr(totals.due)}`);
  return lines.join("\n");
}

export function retailerStatement({ shopName, name, from, to, days, language = "en" }) {
  const gu = language === "gu";
  const rows = (days || [])
    .filter((day) => day.date >= from && day.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const totals = retailerTotals(rows);
  const lines = [shopName || "Shiv Shakti Fast Food", name, rangeLabel(from, to), "--------------------------------"];
  lines.push(`${gu ? "ઓર્ડર" : "Orders"}: ${rows.length}`);
  if (!rows.length) lines.push(gu ? "આ સમયમાં કોઈ ઓર્ડર નથી." : "No order in this period.");
  rows.forEach((day) => {
    lines.push(prettyDate(day.date));
    day.lines.forEach((line) => {
      const qty = [line.pcs ? `${line.pcs} ${gu ? "નંગ" : "pcs"}` : "", line.kg ? `${line.kg} ${gu ? "કિલો" : "kg"}` : ""].filter(Boolean).join(", ");
      lines.push(`${line.name}${qty ? `: ${qty}` : ""}`);
    });
    lines.push(`${gu ? "દિવસનું બિલ" : "Day bill"}: ${inr(day.bill)}`);
  });
  lines.push("--------------------------------");
  lines.push(`${gu ? "કુલ બિલ" : "Total bill"}: ${inr(totals.bill)}`);
  return lines.join("\n");
}
