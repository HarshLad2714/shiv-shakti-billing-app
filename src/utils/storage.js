export const KEYS = {
  items: "shivshakti.v1.items",
  bills: "shivshakti.v1.bills",
  settings: "shivshakti.v1.settings",
  draft: "shivshakti.v1.draft",
  openOrders: "shivshakti.v1.openOrders",
  seq: "shivshakti.v1.seq",
  removed: "shivshakti.v1.removed",
  menuUpdatedAt: "shivshakti.v1.menuUpdatedAt",
  billsUpdatedAt: "shivshakti.v1.billsUpdatedAt",
  vendors: "shivshakti.v1.vendors",
  vendorsUpdatedAt: "shivshakti.v1.vendorsUpdatedAt",
  retailers: "shivshakti.v1.retailers",
  retailersUpdatedAt: "shivshakti.v1.retailersUpdatedAt",
};

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function downloadFile(filename, text, type = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
