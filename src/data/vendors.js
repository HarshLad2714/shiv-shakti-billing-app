import { cleanPhone } from "../utils/format.js";

export const DEFAULT_VENDORS = [
  { id: "dharmesh-shree-ji-bakery", name: "Dharmesh Bhai Shree Ji Bakery", phone: "+919429149998" },
  { id: "sandip-vegetables", name: "Sandip Bhai Vegetables", phone: "+917984822281" },
  { id: "pravin-noodles", name: "Pravin Bhai Noodles and Raw Material", phone: "+918450970882" },
  { id: "jagdamba-milk-paneer", name: "Jagdamba Bakery Milk and Paneer", phone: "" },
  { id: "rajesh-bhai-momos", name: "Rajesh Bhai Momos", phone: "" },
  { id: "pack-tamam-cutlery", name: "Pack Tamam Cutlery", phone: "" },
];

const DEFAULT_IDS = DEFAULT_VENDORS.map((vendor) => vendor.id);

function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(number * 100) / 100;
}

function idList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim().slice(0, 80)))];
}

export function cleanVendor(vendor) {
  if (!vendor || typeof vendor.id !== "string" || !vendor.id.trim()) return null;
  const name = String(vendor.name || "").trim().slice(0, 80);
  if (!name) return null;
  return { id: vendor.id.trim().slice(0, 80), name, phone: cleanPhone(vendor.phone) };
}

export function cleanEntry(entry) {
  if (!entry || typeof entry.id !== "string" || !entry.id.trim()) return null;
  if (typeof entry.vendorId !== "string" || !entry.vendorId.trim()) return null;
  const bill = money(entry.bill);
  const paid = money(entry.paid);
  if (bill === 0 && paid === 0) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date || "")) return null;
  return {
    id: entry.id.trim().slice(0, 80),
    vendorId: entry.vendorId.trim().slice(0, 80),
    date: entry.date,
    note: String(entry.note || "").trim().slice(0, 80),
    bill,
    paid,
  };
}

export function vendorTotals(entries, vendorId) {
  const rows = vendorId ? entries.filter((entry) => entry.vendorId === vendorId) : entries;
  const bill = money(rows.reduce((sum, entry) => sum + entry.bill, 0));
  const paid = money(rows.reduce((sum, entry) => sum + entry.paid, 0));
  return { bill, paid, due: Math.round((bill - paid) * 100) / 100 };
}

export function mergeLedger(local, remote, removedVendorIds = [], removedEntryIds = []) {
  const removedVendors = new Set(idList(removedVendorIds));
  const removedEntries = new Set(idList(removedEntryIds));
  const vendors = new Map();
  for (const vendor of [...DEFAULT_VENDORS, ...(local?.vendors || []), ...(remote?.vendors || [])]) {
    const clean = cleanVendor(vendor);
    if (!clean || removedVendors.has(clean.id)) continue;
    const previous = vendors.get(clean.id);
    vendors.set(clean.id, { ...clean, phone: clean.phone || previous?.phone || "" });
  }
  const entries = new Map();
  for (const entry of [...(local?.entries || []), ...(remote?.entries || [])]) {
    const clean = cleanEntry(entry);
    if (!clean || removedEntries.has(clean.id) || !vendors.has(clean.vendorId)) continue;
    entries.set(clean.id, clean);
  }
  const ordered = [
    ...DEFAULT_IDS.filter((id) => vendors.has(id)).map((id) => vendors.get(id)),
    ...[...vendors.values()].filter((vendor) => !DEFAULT_IDS.includes(vendor.id)).sort((a, b) => a.name.localeCompare(b.name)),
  ];
  return {
    vendors: ordered,
    entries: [...entries.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
  };
}

export function normalizeLedger(raw) {
  const removedVendorIds = idList(raw?.removedVendorIds);
  const removedEntryIds = idList(raw?.removedEntryIds);
  return {
    ...mergeLedger(raw || {}, { vendors: [], entries: [] }, removedVendorIds, removedEntryIds),
    removedVendorIds,
    removedEntryIds,
  };
}

export function combineLedgers(local, remote) {
  const removedVendorIds = idList([...(local?.removedVendorIds || []), ...(remote?.removedVendorIds || [])]);
  const removedEntryIds = idList([...(local?.removedEntryIds || []), ...(remote?.removedEntryIds || [])]);
  return {
    ...mergeLedger(local || {}, remote || {}, removedVendorIds, removedEntryIds),
    removedVendorIds,
    removedEntryIds,
  };
}

export function sameLedger(left, right) {
  return JSON.stringify(normalizeLedger(left)) === JSON.stringify(normalizeLedger(right));
}
