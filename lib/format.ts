export function formatInr(amount?: number | null) {
  return (amount ?? 0)
    .toLocaleString("en-IN", {style: "currency", currency: "INR", maximumFractionDigits: 0})
    .replace("-", "−");
}

/** ₹4.85 L, ₹1.72 Cr. For chart axes and tight spaces. */
export function formatInrCompact(amount: number) {
  const sign = amount < 0 ? "−" : "";
  const value = Math.abs(amount);
  const trim = (n: number) => n.toLocaleString("en-IN", {maximumFractionDigits: n < 10 ? 2 : 1});

  if (value >= 1e7) return `${sign}₹${trim(value / 1e7)} Cr`;
  if (value >= 1e5) return `${sign}₹${trim(value / 1e5)} L`;
  if (value >= 1e3) return `${sign}₹${trim(value / 1e3)}K`;
  return `${sign}₹${trim(value)}`;
}

/** Signed amount with a real minus sign: +₹85,450 or −₹12,000. */
export function formatInrSigned(amount: number) {
  const sign = amount > 0 ? "+" : amount < 0 ? "−" : "";
  return `${sign}${formatInr(Math.abs(amount))}`;
}

export function formatDate(date?: string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatPercent(value: number) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}

/** Share of income kept, or null when there was no income to keep. */
export function formatSaved(income: number, savingsRate: number) {
  if (income <= 0) return null;
  return savingsRate < 0
    ? `${Math.abs(savingsRate).toFixed(1)}% overspent`
    : `${savingsRate.toFixed(1)}% saved`;
}

export function formatNumber(value: number, maximumFractionDigits = 0) {
  return value.toLocaleString("en-IN", {maximumFractionDigits});
}

/** Today's calendar date in India, as YYYY-MM-DD, wherever the server runs. */
export function todayInIndia() {
  return new Date().toLocaleDateString("en-CA", {timeZone: "Asia/Kolkata"});
}

/** 1,25,000 as "1 lakh 25 thousand", to catch a missing or extra zero. */
export function amountInWords(amount: number) {
  let rest = Math.round(Math.abs(amount));
  const parts: string[] = [];
  for (const [size, name] of [
    [1e7, "crore"],
    [1e5, "lakh"],
    [1e3, "thousand"],
  ] as const) {
    const count = Math.floor(rest / size);
    if (count > 0) parts.push(`${formatNumber(count)} ${name}`);
    rest %= size;
  }
  if (rest > 0 || parts.length === 0) parts.push(String(rest));
  return parts.join(" ");
}
