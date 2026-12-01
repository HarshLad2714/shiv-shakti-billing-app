import { useEffect, useMemo, useState } from "react";
import Modal from "../components/Modal";
import PinGate from "../components/PinGate";
import StatementLinks from "../components/StatementLinks";
import { vendorTotals } from "../data/vendors";
import { useApp } from "../store/AppContext";
import { cleanPhone, cn, inr, todayKey } from "../utils/format";
import { vendorStatement } from "../utils/statements";

export default function Vendors() {
  const { staffUnlocked } = useApp();
  if (!staffUnlocked) return <PinGate staff />;
  return <VendorDesk />;
}

function VendorDesk() {
  const { vendors, vendorEntries, addVendor, addVendorEntry, removeVendor, removeVendorEntry, setVendorPhone, settings, lockStaff, t } = useApp();
  const [selectedId, setSelectedId] = useState(vendors[0]?.id || "");
  const [addingVendor, setAddingVendor] = useState(false);
  const [vendorName, setVendorName] = useState("");
  const [pendingVendor, setPendingVendor] = useState(null);
  const [pendingEntry, setPendingEntry] = useState(null);
  const [form, setForm] = useState(() => emptyEntry());
  const selected = vendors.find((vendor) => vendor.id === selectedId) || vendors[0];
  const today = todayKey();
  const overall = useMemo(() => vendorTotals(vendorEntries), [vendorEntries]);
  const todaySpend = useMemo(
    () => vendorTotals(vendorEntries.filter((entry) => entry.date === today)),
    [vendorEntries, today],
  );
  const rows = useMemo(
    () => (selected ? vendorEntries.filter((entry) => entry.vendorId === selected.id) : []),
    [vendorEntries, selected],
  );
  const selectedTotals = vendorTotals(rows);
  const [phone, setPhone] = useState(selected?.phone || "");
  useEffect(() => {
    setPhone(selected?.phone || "");
  }, [selected?.id, selected?.phone]);

  const saveVendor = (event) => {
    event.preventDefault();
    const id = addVendor(vendorName);
    if (!id) return;
    setSelectedId(id);
    setVendorName("");
    setAddingVendor(false);
  };

  const saveEntry = (event) => {
    event.preventDefault();
    if (!selected) return;
    if (addVendorEntry({ ...form, vendorId: selected.id })) setForm(emptyEntry());
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-4 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t("vendors")}</h1>
          <p className="text-sm text-cocoa">{t("vendorHint")}</p>
        </div>
        <button type="button" className="btn-ghost" onClick={lockStaff}>
          {t("lock")}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t("todayExpense")} value={inr(todaySpend.bill)} accent />
        <Stat label={t("totalBilled")} value={inr(overall.bill)} />
        <Stat label={t("totalPaid")} value={inr(overall.paid)} />
        <Stat label={t("totalDue")} value={inr(overall.due)} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
        <section className="rounded-3xl bg-white p-3 shadow-card">
          <button type="button" className="btn-primary mb-3 w-full" onClick={() => setAddingVendor(true)}>
            {t("addVendor")}
          </button>
          <div className="grid gap-2">
            {vendors.map((vendor) => {
              const totals = vendorTotals(vendorEntries, vendor.id);
              const spentToday = vendorTotals(vendorEntries.filter((entry) => entry.vendorId === vendor.id && entry.date === today));
              const active = vendor.id === selected?.id;
              return (
                <button
                  key={vendor.id}
                  type="button"
                  onClick={() => setSelectedId(vendor.id)}
                  className={cn(
                    "rounded-2xl px-3 py-3 text-left",
                    active ? "bg-ink text-white" : "bg-paper text-ink",
                  )}
                >
                  <span className="block font-semibold leading-snug">{vendor.name}</span>
                  <span className={cn("mt-1 block text-sm tabular-nums", active ? "text-gold" : "text-cocoa")}>
                    {t("totalDue")} {inr(totals.due)}
                    {spentToday.bill > 0 ? ` · ${t("todayExpense")} ${inr(spentToday.bill)}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {selected && (
          <section className="rounded-3xl bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl leading-tight">{selected.name}</h2>
                <p className="mt-1 text-sm text-cocoa">
                  {t("totalBilled")} {inr(selectedTotals.bill)} · {t("totalPaid")} {inr(selectedTotals.paid)}
                </p>
              </div>
              <button type="button" className="btn-danger" onClick={() => setPendingVendor(selected)}>
                {t("removeVendor")}
              </button>
            </div>
            <p className="mt-3 rounded-2xl bg-ink px-4 py-3 font-display text-3xl text-gold">{inr(selectedTotals.due)}</p>
            <p className="mt-1 text-sm font-semibold text-cocoa">{t("totalDue")}</p>
            <label className="mt-3 block text-sm font-semibold">
              {t("phone")}
              <input
                className="field mt-1"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                onBlur={() => setVendorPhone(selected.id, phone)}
              />
            </label>
            <StatementLinks
              phone={cleanPhone(phone) || selected.phone}
              textFor={(range) =>
                vendorStatement({
                  shopName: settings.shopName,
                  name: selected.name,
                  from: range.from,
                  to: range.to,
                  entries: rows,
                  language: settings.language,
                })
              }
            />

            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={saveEntry}>
              <label className="text-sm font-semibold sm:col-span-2">
                {t("bought")}
                <input className="field mt-1" value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} placeholder={t("boughtHint")} />
              </label>
              <label className="text-sm font-semibold">
                {t("billAmount")}
                <input className="field mt-1" inputMode="decimal" value={form.bill} onChange={(event) => setForm((current) => ({ ...current, bill: event.target.value.replace(/[^\d.]/g, "") }))} required />
              </label>
              <label className="text-sm font-semibold">
                {t("paidNow")}
                <input className="field mt-1" inputMode="decimal" value={form.paid} onChange={(event) => setForm((current) => ({ ...current, paid: event.target.value.replace(/[^\d.]/g, "") }))} placeholder="0" />
              </label>
              <label className="text-sm font-semibold">
                {t("date")}
                <input className="field mt-1" type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} required />
              </label>
              <div className="flex items-end">
                <button type="submit" className="btn-primary w-full">
                  {t("addPurchase")}
                </button>
              </div>
            </form>

            <div className="mt-4 grid gap-2">
              {rows.length === 0 ? (
                <p className="rounded-2xl bg-paper px-4 py-6 text-center text-sm text-cocoa">{t("noPurchases")}</p>
              ) : (
                rows.map((entry) => {
                  const due = Math.round((entry.bill - entry.paid) * 100) / 100;
                  return (
                    <article key={entry.id} className="flex items-start justify-between gap-3 rounded-2xl bg-paper px-3 py-3">
                      <div className="min-w-0">
                        <p className="font-semibold">{entry.note || t("purchase")}</p>
                        <p className="text-sm text-cocoa">{entry.date}</p>
                        <p className="mt-1 text-sm">
                          {t("totalBilled")} {inr(entry.bill)} · {t("totalPaid")} {inr(entry.paid)} · {t("totalDue")} {inr(due)}
                        </p>
                      </div>
                      <button type="button" className="btn-ghost shrink-0" onClick={() => setPendingEntry(entry)}>
                        {t("delete")}
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>

      <Modal open={addingVendor} title={t("addVendor")} onClose={() => setAddingVendor(false)}>
        <form className="grid gap-3" onSubmit={saveVendor}>
          <label className="text-sm font-semibold">
            {t("vendorName")}
            <input className="field mt-1" value={vendorName} onChange={(event) => setVendorName(event.target.value)} required autoFocus />
          </label>
          <button type="submit" className="btn-primary">
            {t("addVendor")}
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(pendingVendor)} title={t("removeVendor")} onClose={() => setPendingVendor(null)}>
        <p className="text-cocoa">{t("removeVendorBody")}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPendingVendor(null)}>
            {t("cancel")}
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              if (pendingVendor) removeVendor(pendingVendor.id);
              setPendingVendor(null);
            }}
          >
            {t("removeVendor")}
          </button>
        </div>
      </Modal>

      <Modal open={Boolean(pendingEntry)} title={t("delete")} onClose={() => setPendingEntry(null)}>
        <p className="text-cocoa">{t("removePurchaseBody")}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPendingEntry(null)}>
            {t("cancel")}
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              if (pendingEntry) removeVendorEntry(pendingEntry.id);
              setPendingEntry(null);
            }}
          >
            {t("delete")}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function emptyEntry() {
  return { note: "", bill: "", paid: "", date: todayKey() };
}

function Stat({ label, value, accent = false }) {
  return (
    <div className={accent ? "rounded-3xl bg-ink p-4 text-white shadow-card" : "rounded-3xl bg-white p-4 shadow-card"}>
      <p className={accent ? "text-xs font-bold uppercase tracking-wider text-white/60" : "text-xs font-bold uppercase tracking-wider text-cocoa"}>{label}</p>
      <p className={accent ? "mt-1 font-display text-3xl text-gold" : "mt-1 font-display text-3xl"}>{value}</p>
    </div>
  );
}
