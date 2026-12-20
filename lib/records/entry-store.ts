import "server-only";

import {randomUUID} from "node:crypto";
import type {Transaction} from "@sanity/client";

import {
  buildReturnedIncomeDescription,
  entryKind,
  GROQ_RETURNED,
  type RokdaEntry,
} from "@/lib/finance/portfolio";
import {todayInIndia} from "@/lib/format";
import {client} from "@/sanity/lib/client";
import {PRIVATE_PREFIX} from "@/sanity/private/private-ids";

import {
  deleteVersions,
  getVersions,
  isAlreadySaved,
  patchVersions,
  splitEmpty,
  type StoredDocument,
} from "./documents";
import type {EntryInput, SettledEntryInput} from "./entry-input";
import type {PersonChoice} from "./people";

type Reference = {_type: "reference"; _ref: string};
type StoredEntry = StoredDocument &
  RokdaEntry & {
    transactionDate?: string;
    borrower?: Reference;
    returnOf?: Reference;
  };

/** Something the person can fix, as opposed to Sanity being out of reach. */
export class EntryProblem extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

const reference = (_ref: string): Reference => ({_type: "reference", _ref});
const getEntry = (id: string) => getVersions<StoredEntry>("transactions", id);

async function requireEntry(id: string) {
  const entry = await getEntry(id);
  if (!entry) throw new EntryProblem("This entry no longer exists. Reload the page.", 404);
  return entry;
}

/** Turns choices into references, adding new people in the same save as the entry. */
async function resolvePeople(transaction: Transaction, choices: PersonChoice[]) {
  const people = await client.fetch<{_id: string; name?: string}[]>(
    `*[_type == "intermediaries"]{_id, name}`,
    {},
    {cache: "no-store"},
  );
  const ids = new Set(people.map(({_id}) => _id));
  const idByName = new Map(people.map(({_id, name}) => [name?.trim().toLowerCase(), _id]));

  return choices.map((choice) => {
    if (!choice) return null;
    if ("id" in choice) {
      if (!ids.has(choice.id)) {
        throw new EntryProblem("Someone you chose is no longer in People. Reload the page.");
      }
      return reference(choice.id);
    }
    const key = choice.name.toLowerCase();
    const known = idByName.get(key);
    if (known) return reference(known);

    const _id = `${PRIVATE_PREFIX}${randomUUID()}`;
    transaction.create({_id, _type: "intermediaries", name: choice.name});
    idByName.set(key, _id);
    return reference(_id);
  });
}

async function toFields(transaction: Transaction, input: EntryInput) {
  const [sender, receiver, borrower] = await resolvePeople(transaction, [
    input.sender,
    input.receiver,
    input.borrower,
  ]);
  const isLent = input.kind === "lent";
  return {
    transactionType: input.kind === "income" ? "income" : "expense",
    isBorrow: isLent,
    // Says outright that this isn't a return, whatever the words are.
    isReturn: false,
    transactionAmount: input.amount,
    transactionDate: input.date,
    transactionDescription: input.description,
    sender,
    receiver: isLent ? borrower : receiver,
    borrower,
  };
}

export async function createEntry(_id: string, input: EntryInput) {
  const transaction = client.transaction();
  const {set} = splitEmpty(await toFields(transaction, input));
  try {
    await transaction.create({_id, _type: "transactions", ...set}).commit();
  } catch (error) {
    // The first try did save, and only its answer got lost. Keep anything changed since.
    if (!isAlreadySaved(error) || !(await getEntry(_id))) throw error;
    await updateEntry(_id, input);
  }
}

export function isSettled(entry: RokdaEntry) {
  const kind = entryKind(entry);
  return kind === "returnedLoan" || kind === "return";
}

export async function isSettledEntry(id: string) {
  return isSettled((await requireEntry(id)).published);
}

export async function updateEntry(id: string, input: EntryInput) {
  const entry = await requireEntry(id);
  if (isSettled(entry.published)) {
    throw new EntryProblem("This loan was returned meanwhile. Reload the page.");
  }
  const transaction = client.transaction();
  patchVersions(transaction, entry.all, await toFields(transaction, input));
  await transaction.commit();
}

/**
 * The loan for a return, or the return for a loan. New returns point at their loan. Older ones
 * are matched by amount, and only when there's a single match.
 */
async function findOtherHalf(entry: StoredEntry) {
  const halves = await client.fetch<StoredEntry[]>(
    `*[${GROQ_RETURNED} && transactionAmount == $amount]`,
    {amount: entry.transactionAmount},
    {perspective: "published", cache: "no-store"},
  );
  const isReturn = entryKind(entry) === "return";
  if (isReturn && entry.returnOf) {
    return halves.find(({_id}) => _id === entry.returnOf?._ref) ?? null;
  }
  if (!isReturn) {
    const linked = halves.find((half) => half.returnOf?._ref === entry._id);
    if (linked) return linked;
  }

  const taken = new Set(halves.map((half) => half.returnOf?._ref));
  const candidates = halves.filter(
    (half) =>
      entryKind(half) === (isReturn ? "returnedLoan" : "return") &&
      !half.returnOf &&
      !taken.has(half._id),
  );
  return candidates.length === 1 ? candidates[0] : null;
}

async function requireOtherHalf(entry: StoredEntry) {
  const other = await findOtherHalf(entry);
  if (!other) {
    throw new EntryProblem(
      "Couldn't tell which entry is the other half of this loan, so nothing was changed. Fix it in Studio.",
    );
  }
  return other;
}

/** Words and date only. The amount is shared with the other half, so it stays. */
export async function updateSettledEntry(id: string, {date, description}: SettledEntryInput) {
  const entry = await requireEntry(id);
  const isReturn = entryKind(entry.published) === "return";
  const transaction = client.transaction();

  // Older halves are only recognised by their words, so mark them before the words change.
  patchVersions(transaction, entry.all, {
    transactionDate: date,
    transactionDescription: description,
    ...(isReturn
      ? {isReturn: true}
      : {returnedAt: entry.published.returnedAt ?? entry.published.transactionDate}),
  });
  if (isReturn) {
    const loan = await findOtherHalf(entry.published);
    const versions = loan && (await getEntry(loan._id));
    if (versions) patchVersions(transaction, versions.all, {returnedAt: date});
  }
  await transaction.commit();
}

/** A returned loan goes as a pair, so cash at home stays right. */
export async function deleteEntry(id: string) {
  const {published} = await requireEntry(id);
  const transaction = client.transaction();
  if (isSettled(published)) {
    const other = await requireOtherHalf(published);
    const [theReturn, loan] =
      entryKind(published) === "return" ? [published, other] : [other, published];
    // The return points at the loan, so it has to go first.
    deleteVersions(transaction, theReturn._id);
    deleteVersions(transaction, loan._id);
  } else {
    deleteVersions(transaction, id);
  }
  await transaction.commit();
}

export async function recordReturn(id: string) {
  const entry = await requireEntry(id);
  const loan = entry.published;
  if (entryKind(loan) !== "lent") {
    throw new EntryProblem("This loan is already returned. Reload the page.");
  }
  const borrower = loan.borrower
    ? await client.fetch<{name?: string | null} | null>(
        `*[_id == $id][0]{name}`,
        {id: loan.borrower._ref},
        {cache: "no-store"},
      )
    : null;
  const today = todayInIndia();

  // Both writes succeed or neither does, so cash can't be counted twice.
  const transaction = client.transaction().create({
    _id: `${PRIVATE_PREFIX}${randomUUID()}`,
    _type: "transactions",
    transactionType: "income",
    isBorrow: false,
    isReturn: true,
    returnOf: reference(id),
    transactionAmount: loan.transactionAmount,
    transactionDate: today,
    transactionDescription: buildReturnedIncomeDescription(
      borrower?.name?.trim() || "Unknown",
      loan.transactionDescription,
    ),
    ...(loan.borrower && {sender: reference(loan.borrower._ref)}),
  });
  patchVersions(transaction, entry.all, {isBorrow: false, returnedAt: today});
  await transaction.commit();
}

/** Puts a loan back to "still out" and removes its return. Works from either half. */
export async function undoReturn(id: string) {
  const {published} = await requireEntry(id);
  if (!isSettled(published)) {
    throw new EntryProblem("This loan isn't marked as returned. Reload the page.");
  }
  const other = await requireOtherHalf(published);
  const [theReturn, loan] =
    entryKind(published) === "return" ? [published, other] : [other, published];
  const versions = await requireEntry(loan._id);

  const transaction = client.transaction();
  deleteVersions(transaction, theReturn._id);
  patchVersions(transaction, versions.all, {isBorrow: true, returnedAt: null});
  await transaction.commit();
}
