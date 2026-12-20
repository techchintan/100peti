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

import type {PersonChoice} from "./people";

export const ENTRY_KINDS = [
  {value: "income", label: "Income"},
  {value: "expense", label: "Expense"},
  {value: "lent", label: "Lent"},
] as const;

/** The kinds someone can write down. Returned money is recorded against its loan instead. */
export type WritableKind = (typeof ENTRY_KINDS)[number]["value"];

export type EntryInput = {
  kind: WritableKind;
  amount: number;
  date: string;
  description: string | null;
  sender: PersonChoice;
  receiver: PersonChoice;
  borrower: PersonChoice;
};
export type EntryErrors = FieldErrors<EntryInput>;

/** For a loan that came back, or the return itself. Its amount belongs to both halves. */
export type SettledEntryInput = {date: string; description: string};

const MAX_DESCRIPTION = 1000;

function toPerson(value: unknown): PersonChoice {
  const person = asObject(value);
  if (typeof person.id === "string" && person.id) return {id: person.id};
  const name = toText(person.name, 80);
  return name ? {name} : null;
}

const samePerson = (a: PersonChoice, b: PersonChoice) =>
  a != null && b != null && JSON.stringify(a) === JSON.stringify(b);

export function parseEntryInput(raw: unknown, today: string): Result<EntryInput, EntryErrors> {
  const body = asObject(raw);
  const kind = ENTRY_KINDS.find(({value}) => value === body.kind)?.value;
  const sender = toPerson(body.sender);
  const receiver = kind === "lent" ? null : toPerson(body.receiver);
  const borrower = kind === "lent" ? toPerson(body.borrower) : null;

  const errors = onlyErrors<keyof EntryInput>({
    kind: kind ? null : "Choose income, expense or lent",
    amount: rupeeError(body.amount),
    date: pastDateError(body.date, today),
    receiver: samePerson(sender, receiver) ? "From and To are the same person" : null,
    borrower:
      kind !== "lent"
        ? null
        : !borrower
          ? "Choose who has the money"
          : samePerson(sender, borrower)
            ? "You can't lend to the same person it's from"
            : null,
  });
  if (Object.keys(errors).length > 0) return {ok: false, errors};

  return {
    ok: true,
    data: {
      kind: kind!,
      amount: toNumber(body.amount)!,
      date: body.date as string,
      description: toText(body.description, MAX_DESCRIPTION),
      sender,
      receiver,
      borrower,
    },
  };
}

export function parseSettledEntryInput(
  raw: unknown,
  today: string,
): Result<SettledEntryInput, EntryErrors> {
  const body = asObject(raw);
  const description = toText(body.description, MAX_DESCRIPTION);
  const errors = onlyErrors<keyof EntryInput>({
    date: pastDateError(body.date, today),
    description: description ? null : "Write what it was for",
  });
  if (Object.keys(errors).length > 0) return {ok: false, errors};
  return {ok: true, data: {date: body.date as string, description: description!}};
}
