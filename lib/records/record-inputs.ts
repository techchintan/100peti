import {
  asObject,
  onlyErrors,
  pastDateError,
  rupeeError,
  toNumber,
  toText,
  type FieldErrors,
  type Result,
} from "@/lib/parse";

type Parsed<T> = Result<T, FieldErrors<T>>;

const finish = <T>(errors: FieldErrors<T>, data: () => T): Parsed<T> =>
  Object.keys(errors).length > 0 ? {ok: false, errors} : {ok: true, data: data()};

/* New notes */

export const NOTE_DENOMINATIONS = [500, 200, 100, 50, 20, 10] as const;
export const MAX_LOOSE_NOTES = 49;

export type CashNoteInput = {
  denomination: number;
  bundles100: number;
  bundles50: number;
  looseNotes: number;
  lastCounted: string;
  notes: string | null;
};

function countError(value: unknown, max: number) {
  // An empty box means none.
  const number = value == null || value === "" ? 0 : toNumber(value);
  if (number == null || number < 0 || !Number.isInteger(number)) return "Enter a whole number";
  if (number > max) {
    return max === MAX_LOOSE_NOTES ? "Put 50 or more in a bundle" : "That count looks too high";
  }
  return null;
}

export function parseCashNoteInput(raw: unknown, today: string): Parsed<CashNoteInput> {
  const body = asObject(raw);
  const denomination = NOTE_DENOMINATIONS.find((value) => value === toNumber(body.denomination));
  return finish(
    onlyErrors<keyof CashNoteInput>({
      denomination: denomination ? null : "Choose a note",
      bundles100: countError(body.bundles100, 100_000),
      bundles50: countError(body.bundles50, 100_000),
      looseNotes: countError(body.looseNotes, MAX_LOOSE_NOTES),
      lastCounted: pastDateError(body.lastCounted, today),
    }),
    () => ({
      denomination: denomination!,
      bundles100: toNumber(body.bundles100) ?? 0,
      bundles50: toNumber(body.bundles50) ?? 0,
      looseNotes: toNumber(body.looseNotes) ?? 0,
      lastCounted: body.lastCounted as string,
      notes: toText(body.notes, 1000),
    }),
  );
}

/* Trading */

export const ASSET_TYPES = [
  {value: "stock", label: "Stock"},
  {value: "mutual-fund", label: "Mutual fund"},
  {value: "etf", label: "ETF"},
  {value: "bond", label: "Bond or FD"},
  {value: "other", label: "Other"},
] as const;

export type HoldingInput = {
  name: string;
  assetType: string | null;
  platform: string | null;
  status: "active" | "sold";
  purchaseDate: string | null;
  investedAmount: number;
  currentValue: number;
  notes: string | null;
};

export function parseHoldingInput(raw: unknown, today: string): Parsed<HoldingInput> {
  const body = asObject(raw);
  const name = toText(body.name, 120);
  return finish(
    onlyErrors<keyof HoldingInput>({
      name: name ? null : "Give this holding a name",
      purchaseDate: pastDateError(body.purchaseDate, today, {optional: true}),
      investedAmount: rupeeError(body.investedAmount, {min: 0}),
      currentValue: rupeeError(body.currentValue, {min: 0}),
    }),
    () => ({
      name: name!,
      assetType: ASSET_TYPES.find(({value}) => value === body.assetType)?.value ?? null,
      platform: toText(body.platform, 120),
      status: body.status === "sold" ? "sold" : "active",
      purchaseDate: toText(body.purchaseDate, 10),
      investedAmount: toNumber(body.investedAmount)!,
      currentValue: toNumber(body.currentValue)!,
      notes: toText(body.notes, 1000),
    }),
  );
}

/* Notebook */

export type NoteInput = {title: string; details: string | null; amount: number | null};

const MAX_NOTE_TITLE = 160;

export function parseNoteInput(raw: unknown): Parsed<NoteInput> {
  const body = asObject(raw);
  const title = toText(body.title, 1000);
  return finish(
    onlyErrors<keyof NoteInput>({
      title: !title
        ? "Write what to remember"
        : title.length > MAX_NOTE_TITLE
          ? `Keep this under ${MAX_NOTE_TITLE} letters. The rest fits in details`
          : null,
      amount: rupeeError(body.amount, {optional: true}),
    }),
    () => ({
      title: title!,
      details: toText(body.details, 4000),
      amount: toNumber(body.amount),
    }),
  );
}

/* People */

export type PersonInput = {
  name: string;
  relationship: string | null;
  mobileNumber: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  swiftCode: string | null;
  bankLocation: string | null;
};

export function parsePersonInput(raw: unknown): Parsed<PersonInput> {
  const body = asObject(raw);
  const name = toText(body.name, 80);
  const accountNumber = toText(body.accountNumber, 40)?.replace(/\s/g, "") ?? null;
  return finish(
    onlyErrors<keyof PersonInput>({
      name: name ? null : "Enter a name",
      accountNumber:
        accountNumber && !/^\d+$/.test(accountNumber) ? "An account number only has digits" : null,
    }),
    () => ({
      name: name!,
      relationship: toText(body.relationship, 60),
      mobileNumber: toText(body.mobileNumber, 30),
      bankName: toText(body.bankName, 80),
      accountNumber,
      ifscCode: toText(body.ifscCode, 20)?.toUpperCase() ?? null,
      swiftCode: toText(body.swiftCode, 20)?.toUpperCase() ?? null,
      bankLocation: toText(body.bankLocation, 120),
    }),
  );
}
