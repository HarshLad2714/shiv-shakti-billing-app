import { getStore } from "@netlify/blobs";
import { combineLedgers } from "../../src/data/vendors.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function publicLedger(data) {
  const ledger = combineLedgers({ vendors: [], entries: [], removedVendorIds: [], removedEntryIds: [] }, data || {});
  return { ...ledger, updatedAt: Number(data?.updatedAt) || 0 };
}

export default async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const store = getStore("shiv-shakti-menu");
  const current = await store.get("vendors", { type: "json" });

  if (request.method === "GET") return json(publicLedger(current));
  if (request.method !== "PUT") return json({ error: "method" }, 405);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "body" }, 400);
  }

  const menu = await store.get("menu", { type: "json" });
  const storedPin = menu?.pin || "1234";
  if (String(body.pin || "") !== String(storedPin)) return json({ error: "pin" }, 401);
  if (!Array.isArray(body.vendors) || !Array.isArray(body.entries)) return json({ error: "vendors" }, 400);
  if (body.vendors.length > 200 || body.entries.length > 5000) return json({ error: "vendors" }, 400);

  const serverAt = Number(current?.updatedAt) || 0;
  const baseAt = Number(body.baseUpdatedAt) || 0;
  if (current && serverAt !== baseAt) return json(publicLedger(current), 409);

  const next = { ...combineLedgers(current || {}, body), updatedAt: Date.now() };
  await store.setJSON("vendors", next);
  return json(publicLedger(next));
};

export const config = { path: "/api/vendors" };
