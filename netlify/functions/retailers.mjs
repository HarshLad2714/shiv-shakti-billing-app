import { getStore } from "@netlify/blobs";
import { combineBooks } from "../../src/data/retailers.js";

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

function publicBook(data) {
  const book = combineBooks({ retailers: [], days: [], removedRetailerIds: [], removedDayIds: [] }, data || {});
  return { ...book, updatedAt: Number(data?.updatedAt) || 0 };
}

export default async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const store = getStore("shiv-shakti-menu");
  const current = await store.get("retailers", { type: "json" });

  if (request.method === "GET") return json(publicBook(current));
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
  if (!Array.isArray(body.retailers) || !Array.isArray(body.days)) return json({ error: "retailers" }, 400);
  if (body.retailers.length > 100 || body.days.length > 8000) return json({ error: "retailers" }, 400);

  const serverAt = Number(current?.updatedAt) || 0;
  const baseAt = Number(body.baseUpdatedAt) || 0;
  if (current && serverAt !== baseAt) return json(publicBook(current), 409);

  const next = { ...combineBooks(current || {}, body), updatedAt: Date.now() };
  await store.setJSON("retailers", next);
  return json(publicBook(next));
};

export const config = { path: "/api/retailers" };
