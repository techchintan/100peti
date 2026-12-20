/** Reads what a form sends. The browser uses these for field errors, the server to be sure. */

export type Result<T, E> = {ok: true; data: T} | {ok: false; errors: E};
export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

/** Nothing here is worth more than 1,000 crore, so a longer number is a typing slip. */
const MAX_RUPEES = 10_000_000_000;

export function asObject(raw: unknown) {
  return (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
}

export function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const number = Number(value.replace(/[,₹\s]/g, ""));
  return Number.isFinite(number) ? number : null;
}

export function toText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  return value.trim().slice(0, max) || null;
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const isEmpty = (value: unknown) =>
  value == null || (typeof value === "string" && value.trim() === "");

/** What's wrong with an amount of whole rupees, or null when it's fine. */
export function rupeeError(value: unknown, {min = 1, optional = false} = {}): string | null {
  if (isEmpty(value)) return optional ? null : "Enter the amount";
  const number = toNumber(value);
  if (number == null) return "Enter an amount in rupees";
  if (number < min) return min > 0 ? "Enter an amount above 0" : "This can't be below 0";
  if (!Number.isInteger(number)) return "Enter whole rupees, without paise";
  if (number > MAX_RUPEES) return "That amount looks too high. Check the zeros";
  return null;
}

/** What's wrong with a date that should already have happened. */
export function pastDateError(value: unknown, today: string, {optional = false} = {}) {
  if (isEmpty(value)) return optional ? null : "Choose a date";
  if (!isCalendarDate(value)) return "Choose a date from the calendar";
  return value > today ? "This date is in the future" : null;
}

/** Drops the fields that have nothing wrong. */
export function onlyErrors<K extends string>(errors: Partial<Record<K, string | null>>) {
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error)) as Partial<
    Record<K, string>
  >;
}
