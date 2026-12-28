const inrFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatINR(
  value: number | null | undefined,
  options?: { showPlus?: boolean; decimals?: boolean; accountingParens?: boolean }
): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "₹0";
  const abs = Math.abs(num);
  const formatted = options?.decimals
    ? inrDecimalFormatter.format(abs)
    : inrFormatter.format(Math.round(abs));

  if (num < -0.005) {
    return options?.accountingParens ? `(₹${formatted})` : `-₹${formatted}`;
  }
  if (num > 0.005 && options?.showPlus) {
    return `+₹${formatted}`;
  }
  return `₹${formatted}`;
}

export function formatCompactINR(value: number): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "₹0";
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)}Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2)}L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatDateDisplay(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  const [, yyyy, mm, dd] = m;
  const monthIdx = Number(mm) - 1;
  const mon = MONTHS_SHORT[monthIdx] ?? mm;
  return `${dd} ${mon} ${yyyy}`;
}

export function formatMonthKey(isoDate: string | null | undefined): string | null {
  if (!isoDate) return null;
  const m = isoDate.match(/^(\d{4})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}` : null;
}

export function formatMonthLabel(monthKey: string): string {
  const m = monthKey.match(/^(\d{4})-(\d{2})/);
  if (!m) return monthKey;
  const monthIdx = Number(m[2]) - 1;
  return `${MONTHS_SHORT[monthIdx] ?? m[2]} ${m[1]}`;
}

export function todayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function addMonthsToKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split("-");
  const y = Number(yStr) || 2026;
  const m = (Number(mStr) || 1) - 1;
  const total = y * 12 + m + delta;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, "0")}`;
}

export function daysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split("-");
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 1;
  return new Date(y, m, 0).getDate();
}
