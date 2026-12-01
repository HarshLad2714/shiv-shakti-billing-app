import { periodRange } from "../utils/periods";
import { whatsappUrl } from "../utils/format";
import { useApp } from "../store/AppContext";

const PERIODS = [
  ["day", "daily"],
  ["week", "weekly"],
  ["month", "monthly"],
  ["quarter", "quarterly"],
];

export default function StatementLinks({ phone, textFor }) {
  const { t } = useApp();
  return (
    <div className="mt-3">
      <p className="text-sm font-semibold">{t("sendBill")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {PERIODS.map(([period, label]) => (
          <a
            key={period}
            className="btn-primary"
            href={whatsappUrl(textFor(periodRange(period)), phone)}
            target="_blank"
            rel="noreferrer"
          >
            {t("whatsapp")} · {t(label)}
          </a>
        ))}
      </div>
    </div>
  );
}
