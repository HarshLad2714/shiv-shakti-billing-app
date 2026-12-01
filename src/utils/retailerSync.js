async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export async function fetchLiveRetailers(url = "/api/retailers") {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("retailers");
  return readJson(response);
}

export async function saveLiveRetailers({ book, pin, baseUpdatedAt }, url = "/api/retailers") {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...book, pin, baseUpdatedAt }),
  });
  const data = await readJson(response);
  if (response.status === 409) return { conflict: true, book: data };
  if (response.status === 401) return { denied: true };
  if (!response.ok) throw new Error("retailers");
  return { ok: true, book: data };
}
