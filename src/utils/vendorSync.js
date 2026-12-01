async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export async function fetchLiveVendors(url = "/api/vendors") {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("vendors");
  return readJson(response);
}

export async function saveLiveVendors({ ledger, pin, baseUpdatedAt }, url = "/api/vendors") {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...ledger, pin, baseUpdatedAt }),
  });
  const data = await readJson(response);
  if (response.status === 409) return { conflict: true, ledger: data };
  if (response.status === 401) return { denied: true };
  if (!response.ok) throw new Error("vendors");
  return { ok: true, ledger: data };
}
