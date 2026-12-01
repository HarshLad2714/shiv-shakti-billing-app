import { useEffect, useMemo, useState } from "react";
import Modal from "../components/Modal";
import PinGate from "../components/PinGate";
import StatementLinks from "../components/StatementLinks";
import { retailerTotals } from "../data/retailers";
import { useApp } from "../store/AppContext";
import { cleanPhone, cn, inr, todayKey } from "../utils/format";
import { retailerStatement } from "../utils/statements";

export default function Retailers() {
  const { staffUnlocked } = useApp();
  if (!staffUnlocked) return <PinGate staff />;
  return <RetailerDesk />;
}

function RetailerDesk() {
  const { items, retailers, retailerDays, addRetailer, saveRetailerDay, removeRetailerDay, removeRetailer, setRetailerPhone, settings, lockStaff, t } = useApp();
  const [selectedId, setSelectedId] = useState(retailers[0]?.id || "");
  const [date, setDate] = useState(todayKey);
  const [bill, setBill] = useState("");
  const [lines, setLines] = useState([]);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [retailerName, setRetailerName] = useState("");
  const [pendingDay, setPendingDay] = useState(null);
  const [pendingRetailer, setPendingRetailer] = useState(null);
  const selected = retailers.find((retailer) => retailer.id === selectedId) || retailers[0];
  const overall = useMemo(() => retailerTotals(retailerDays), [retailerDays]);
  const selectedDays = useMemo(
    () => retailerDays.filter((day) => day.retailerId === selected?.id),
    [retailerDays, selected],
  );
  const todayBill = selectedDays.find((day) => day.date === todayKey())?.bill || 0;
  const [phone, setPhone] = useState(selected?.phone || "");
  useEffect(() => {
    setPhone(selected?.phone || "");
  }, [selected?.id, selected?.phone]);

  useEffect(() => {
    const day = retailerDays.find((entry) => entry.retailerId === selected?.id && entry.date === date);
    setBill(day ? String(day.bill) : "");
    setLines(day ? day.lines.map((line) => ({ ...line, pcs: line.pcs ? String(line.pcs) : "", kg: line.kg ? String(line.kg) : "" })) : []);
  }, [selected?.id, date, retailerDays]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter((item) => item?.name && !item.hidden && (item.name.toLowerCase().includes(q) || (item.nameGu || "").includes(query.trim())))
      .slice(0, 8);
  }, [items, query]);

  const addLine = (item) => {
    setLines((current) => {
      if (current.some((line) => (item.id && line.itemId === item.id) || line.name.toLowerCase() === item.name.toLowerCase())) return current;
      return [...current, { id: crypto.randomUUID(), itemId: item.id || "", name: item.name, pcs: "", kg: "" }];
    });
    setQuery("");
  };

  const saveDay = (event) => {
    event.preventDefault();
    if (!selected) return;
    const ok = saveRetailerDay({ retailerId: selected.id, date, bill, lines });
    if (ok) setQuery("");
  };

  const saveRetailer = (event) => {
    event.preventDefault();
    const id = addRetailer(retailerName);
    if (!id) return;
    setSelectedId(id);
    setRetailerName("");
    setAdding(false);
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-4 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t("retailers")}</h1>
          <p className="text-sm text-cocoa">{t("retailerHint")}</p>
        </div>
        <button type="button" className="btn-ghost" onClick={lockStaff}>{t("lock")}</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={t("dayBill")} value={inr(todayBill)} />
        <Stat label={t("totalBilled")} value={inr(overall.bill)} />
        <Stat label={`${t("pcs")} / ${t("kg")}`} value={`${overall.pcs} / ${overall.kg}`} accent />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
        <section className="rounded-3xl bg-white p-3 shadow-card">
          <button type="button" className="btn-primary mb-3 w-full" onClick={() => setAdding(true)}>{t("addRetailer")}</button>
          <div className="grid gap-2">
            {retailers.map((retailer) => {
              const totals = retailerTotals(retailerDays, retailer.id);
              const active = retailer.id === selected?.id;
              return (
                <button
                  key={retailer.id}
                  type="button"
                  onClick={() => setSelectedId(retailer.id)}
                  className={cn("rounded-2xl px-3 py-3 text-left", active ? "bg-ink text-white" : "bg-paper text-ink")}
                >
                  <span className="block font-semibold leading-snug">{retailer.name}</span>
                  <span className={cn("mt-1 block text-sm tabular-nums", active ? "text-gold" : "text-cocoa")}>
                    {t("totalBilled")} {inr(totals.bill)}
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
                <p className="mt-1 text-sm text-cocoa">{t("retailerDayHint")}</p>
              </div>
              <button type="button" className="btn-danger" onClick={() => setPendingRetailer(selected)}>{t("removeRetailer")}</button>
            </div>
            <label className="mt-3 block text-sm font-semibold">
              {t("phone")}
              <input
                className="field mt-1"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                onBlur={() => setRetailerPhone(selected.id, phone)}
              />
            </label>
            <StatementLinks
              phone={cleanPhone(phone) || selected.phone}
              textFor={(range) =>
                retailerStatement({
                  shopName: settings.shopName,
                  name: selected.name,
                  from: range.from,
                  to: range.to,
                  days: selectedDays,
                  language: settings.language,
                })
              }
            />

            <form className="mt-4 grid gap-3" onSubmit={saveDay}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  {t("date")}
                  <input className="field mt-1" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
                </label>
                <label className="text-sm font-semibold">
                  {t("dayBill")}
                  <input className="field mt-1" inputMode="decimal" value={bill} onChange={(event) => setBill(event.target.value.replace(/[^\d.]/g, ""))} required />
                </label>
              </div>

              <label className="text-sm font-semibold">
                {t("searchItem")}
                <input className="field mt-1" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} />
              </label>
              {query.trim() && (
                <div className="grid gap-2">
                  {matches.map((item) => (
                    <button key={item.id} type="button" className="rounded-2xl bg-paper px-3 py-2 text-left font-semibold" onClick={() => addLine(item)}>
                      {item.name}
                    </button>
                  ))}
                  <button type="button" className="btn-ghost" onClick={() => addLine({ name: query.trim() })}>
                    {t("addItem")}: {query.trim()}
                  </button>
                </div>
              )}

              <div className="grid gap-2">
                {lines.length === 0 ? (
                  <p className="rounded-2xl bg-paper px-4 py-6 text-center text-sm text-cocoa">{t("noDispatch")}</p>
                ) : (
                  lines.map((line) => (
                    <article key={line.id} className="grid gap-2 rounded-2xl bg-paper px-3 py-3 sm:grid-cols-[minmax(0,1fr)_6rem_6rem_auto] sm:items-end">
                      <p className="font-semibold">{line.name}</p>
                      <label className="text-sm font-semibold">
                        {t("pcs")}
                        <input className="field mt-1" inputMode="decimal" value={line.pcs} onChange={(event) => updateLine(setLines, line.id, "pcs", event.target.value)} />
                      </label>
                      <label className="text-sm font-semibold">
                        {t("kg")}
                        <input className="field mt-1" inputMode="decimal" value={line.kg} onChange={(event) => updateLine(setLines, line.id, "kg", event.target.value)} />
                      </label>
                      <button type="button" className="btn-ghost" onClick={() => setLines((current) => current.filter((entry) => entry.id !== line.id))}>
                        {t("delete")}
                      </button>
                    </article>
                  ))
                )}
              </div>
              <button type="submit" className="btn-primary">{t("saveDay")}</button>
            </form>

            <div className="mt-4 grid gap-2">
              {selectedDays.map((day) => (
                <article key={day.id} className="rounded-2xl bg-paper px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <button type="button" className="min-w-0 text-left" onClick={() => setDate(day.date)}>
                      <p className="font-semibold">{day.date}</p>
                      <p className="text-sm text-cocoa">{t("dayBill")} {inr(day.bill)}</p>
                    </button>
                    <button type="button" className="btn-ghost shrink-0" onClick={() => setPendingDay(day)}>{t("delete")}</button>
                  </div>
                  <ul className="mt-2 grid gap-1 text-sm">
                    {day.lines.map((line) => (
                      <li key={line.id}>
                        {line.name}
                        {line.pcs ? ` · ${line.pcs} ${t("pcs")}` : ""}
                        {line.kg ? ` · ${line.kg} ${t("kg")}` : ""}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      <Modal open={adding} title={t("addRetailer")} onClose={() => setAdding(false)}>
        <form className="grid gap-3" onSubmit={saveRetailer}>
          <label className="text-sm font-semibold">
            {t("retailerName")}
            <input className="field mt-1" value={retailerName} onChange={(event) => setRetailerName(event.target.value)} required autoFocus />
          </label>
          <button type="submit" className="btn-primary">{t("addRetailer")}</button>
        </form>
      </Modal>

      <Modal open={Boolean(pendingRetailer)} title={t("removeRetailer")} onClose={() => setPendingRetailer(null)}>
        <p className="text-cocoa">{t("removeRetailerBody")}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPendingRetailer(null)}>{t("cancel")}</button>
          <button type="button" className="btn-danger" onClick={() => { if (pendingRetailer) removeRetailer(pendingRetailer.id); setPendingRetailer(null); }}>{t("removeRetailer")}</button>
        </div>
      </Modal>

      <Modal open={Boolean(pendingDay)} title={t("delete")} onClose={() => setPendingDay(null)}>
        <p className="text-cocoa">{t("removeDayBody")}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPendingDay(null)}>{t("cancel")}</button>
          <button type="button" className="btn-danger" onClick={() => { if (pendingDay) removeRetailerDay(pendingDay.id); setPendingDay(null); }}>{t("delete")}</button>
        </div>
      </Modal>
    </div>
  );
}

function updateLine(setLines, id, key, value) {
  const clean = value.replace(/[^\d.]/g, "");
  setLines((current) => current.map((line) => (line.id === id ? { ...line, [key]: clean } : line)));
}

function Stat({ label, value, accent = false }) {
  return (
    <div className={accent ? "rounded-3xl bg-ink p-4 text-white shadow-card" : "rounded-3xl bg-white p-4 shadow-card"}>
      <p className={accent ? "text-xs font-bold uppercase tracking-wider text-white/60" : "text-xs font-bold uppercase tracking-wider text-cocoa"}>{label}</p>
      <p className={accent ? "mt-1 font-display text-3xl text-gold" : "mt-1 font-display text-3xl"}>{value}</p>
    </div>
  );
}
