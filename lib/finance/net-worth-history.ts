import type {AssetKey} from "@/lib/wealth";

export type NetWorthMonth = {month: string; total: number} & Record<AssetKey, number>;

const PARTS: AssetKey[] = ["cash", "notes", "trading", "gold", "lent"];

export function toNetWorthMonth(month: string, parts: Record<AssetKey, number>): NetWorthMonth {
  return {month, ...parts, total: PARTS.reduce((sum, key) => sum + parts[key], 0)};
}

export function isSameMonthRecord(a: NetWorthMonth | undefined, b: NetWorthMonth) {
  return a != null && a.total === b.total && PARTS.every((key) => a[key] === b[key]);
}

/** Saved months, with the current one always taken from today's live figures. */
export function withCurrentMonth(saved: NetWorthMonth[], current: NetWorthMonth) {
  return [...saved.filter(({month}) => month < current.month), current].sort((a, b) =>
    a.month.localeCompare(b.month),
  );
}

export function formatMonth(month: string, style: "short" | "long" = "short") {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1, 1)).toLocaleDateString("en-IN", {
    month: style,
    year: "numeric",
    timeZone: "UTC",
  });
}

export function nextMonth(month: string) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 1)).toISOString().slice(0, 7);
}
