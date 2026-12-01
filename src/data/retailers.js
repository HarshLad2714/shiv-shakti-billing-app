import { cleanPhone } from "../utils/format.js";

export const DEFAULT_RETAILERS = [
  { id: "pravin-bhai", name: "Pravin Bhai", phone: "+918450970882" },
  { id: "manthan-prajapati", name: "Manthan Prajapati", phone: "+918238700513" },
];

const DEFAULT_IDS = DEFAULT_RETAILERS.map((retailer) => retailer.id);

function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(number * 100) / 100;
}

function qty(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(number * 1000) / 1000;
}

function idList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim().slice(0, 80)))];
}

export function cleanRetailer(retailer) {
  if (!retailer || typeof retailer.id !== "string" || !retailer.id.trim()) return null;
  const name = String(retailer.name || "").trim().slice(0, 80);
  if (!name) return null;
  return { id: retailer.id.trim().slice(0, 80), name, phone: cleanPhone(retailer.phone) };
}

export function cleanLine(line) {
  if (!line) return null;
  const name = String(line.name || "").trim().slice(0, 80);
  const pcs = qty(line.pcs);
  const kg = qty(line.kg);
  if (!name || (pcs === 0 && kg === 0)) return null;
  return {
    id: String(line.id || name).trim().slice(0, 80),
    itemId: String(line.itemId || "").trim().slice(0, 80),
    name,
    pcs,
    kg,
  };
}

export function cleanDay(day) {
  if (!day || typeof day.id !== "string" || !day.id.trim()) return null;
  if (typeof day.retailerId !== "string" || !day.retailerId.trim()) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date || "")) return null;
  const lines = (Array.isArray(day.lines) ? day.lines : []).map(cleanLine).filter(Boolean).slice(0, 80);
  const bill = money(day.bill);
  if (!lines.length && bill === 0) return null;
  return {
    id: day.id.trim().slice(0, 80),
    retailerId: day.retailerId.trim().slice(0, 80),
    date: day.date,
    bill,
    lines,
  };
}

export function retailerTotals(days, retailerId) {
  const rows = retailerId ? days.filter((day) => day.retailerId === retailerId) : days;
  return {
    bill: money(rows.reduce((sum, day) => sum + day.bill, 0)),
    pcs: qty(rows.reduce((sum, day) => sum + day.lines.reduce((lineSum, line) => lineSum + line.pcs, 0), 0)),
    kg: qty(rows.reduce((sum, day) => sum + day.lines.reduce((lineSum, line) => lineSum + line.kg, 0), 0)),
  };
}

function preferDay(current, incoming) {
  if (!current) return incoming;
  if (incoming.bill !== current.bill) return incoming.bill > current.bill ? incoming : current;
  if (incoming.lines.length !== current.lines.length) return incoming.lines.length > current.lines.length ? incoming : current;
  return incoming.id > current.id ? incoming : current;
}

export function mergeBooks(local, remote, removedRetailerIds = [], removedDayIds = []) {
  const removedRetailers = new Set(idList(removedRetailerIds));
  const removedDays = new Set(idList(removedDayIds));
  const retailers = new Map();
  for (const retailer of [...DEFAULT_RETAILERS, ...(local?.retailers || []), ...(remote?.retailers || [])]) {
    const clean = cleanRetailer(retailer);
    if (!clean || removedRetailers.has(clean.id)) continue;
    const previous = retailers.get(clean.id);
    retailers.set(clean.id, { ...clean, phone: clean.phone || previous?.phone || "" });
  }
  const days = new Map();
  for (const day of [...(local?.days || []), ...(remote?.days || [])]) {
    const clean = cleanDay(day);
    if (!clean || removedDays.has(clean.id) || !retailers.has(clean.retailerId)) continue;
    const key = `${clean.retailerId}|${clean.date}`;
    days.set(key, preferDay(days.get(key), clean));
  }
  const ordered = [
    ...DEFAULT_IDS.filter((id) => retailers.has(id)).map((id) => retailers.get(id)),
    ...[...retailers.values()].filter((retailer) => !DEFAULT_IDS.includes(retailer.id)).sort((a, b) => a.name.localeCompare(b.name)),
  ];
  return {
    retailers: ordered,
    days: [...days.values()].sort((a, b) => b.date.localeCompare(a.date) || a.retailerId.localeCompare(b.retailerId)),
  };
}

export function normalizeBook(raw) {
  const removedRetailerIds = idList(raw?.removedRetailerIds);
  const removedDayIds = idList(raw?.removedDayIds);
  return {
    ...mergeBooks(raw || {}, { retailers: [], days: [] }, removedRetailerIds, removedDayIds),
    removedRetailerIds,
    removedDayIds,
  };
}

export function combineBooks(local, remote) {
  const removedRetailerIds = idList([...(local?.removedRetailerIds || []), ...(remote?.removedRetailerIds || [])]);
  const removedDayIds = idList([...(local?.removedDayIds || []), ...(remote?.removedDayIds || [])]);
  return {
    ...mergeBooks(local || {}, remote || {}, removedRetailerIds, removedDayIds),
    removedRetailerIds,
    removedDayIds,
  };
}

export function sameBook(left, right) {
  return JSON.stringify(normalizeBook(left)) === JSON.stringify(normalizeBook(right));
}
