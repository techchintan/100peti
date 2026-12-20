import type {useClient} from "sanity";

import {isExposedId, PRIVATE_TYPES, toPrivateId} from "./private-ids";

type StudioClient = ReturnType<typeof useClient>;
type Transaction = ReturnType<StudioClient["transaction"]>;

export type RawDocument = {_id: string; _type: string; _rev?: string} & Record<string, unknown>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Copies a value, pointing references at the new IDs of the records that are moving. */
export function repoint(value: unknown, moving: ReadonlySet<string>): unknown {
  if (Array.isArray(value)) return value.map((item) => repoint(item, moving));
  if (!isObject(value)) return value;

  const copy = Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, repoint(inner, moving)]),
  );
  if (typeof copy._ref === "string" && moving.has(copy._ref)) copy._ref = toPrivateId(copy._ref);
  return copy;
}

/** A draft's references to new records are held loosely until it's published. */
function settleReferences(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(settleReferences);
  if (!isObject(value)) return value;

  const {_strengthenOnPublish, ...rest} = value;
  if (isObject(_strengthenOnPublish) && !_strengthenOnPublish.weak) delete rest._weak;
  return Object.fromEntries(
    Object.entries(rest).map(([key, inner]) => [key, settleReferences(inner)]),
  );
}

const SET_BY_SANITY = new Set(["_rev", "_updatedAt", "_system", "_originalId"]);

/** Keeps `_createdAt`, so a record's age survives the move. */
function withoutSystemFields(document: RawDocument) {
  return Object.fromEntries(
    Object.entries(document).filter(([key]) => !SET_BY_SANITY.has(key)),
  ) as RawDocument;
}

async function fetchReferrers(client: StudioClient, ids: string[]) {
  return client.fetch<RawDocument[]>(`*[references($ids)]`, {ids}, {perspective: "raw"});
}

function patchReferrers(
  transaction: Transaction,
  referrers: RawDocument[],
  moving: ReadonlySet<string>,
) {
  for (const {_rev, ...referrer} of referrers) {
    const fields = Object.entries(referrer).filter(([key]) => !key.startsWith("_"));
    transaction.patch(referrer._id, {
      ifRevisionID: _rev,
      set: Object.fromEntries(fields.map(([key, value]) => [key, repoint(value, moving)])),
    });
  }
}

/**
 * Gives records a private ID in one transaction: copies first, then references, then the old
 * versions go. Sanity applies all of it or none of it.
 */
async function move(client: StudioClient, documents: RawDocument[]) {
  const moving = new Set(documents.map((document) => document._id));
  const referrers = (await fetchReferrers(client, [...moving])).filter(({_id}) => !moving.has(_id));
  const transaction = client.transaction();

  for (const document of documents) {
    const copy = repoint(withoutSystemFields(document), moving) as RawDocument;
    transaction.create({...copy, _id: toPrivateId(document._id)});
  }
  patchReferrers(transaction, referrers, moving);
  for (const document of [...documents].reverse()) transaction.delete(document._id);

  await transaction.commit({visibility: "sync"});
}

const SAVE_TIMEOUT_MS = 8_000;

/** Studio saves as you type, a moment behind. Publishing before it catches up would lose words. */
async function waitUntilSaved(client: StudioClient, draft: RawDocument) {
  const fingerprint = (document: RawDocument | null | undefined) =>
    document &&
    JSON.stringify(
      Object.entries(withoutSystemFields(document)).sort(([a], [b]) => a.localeCompare(b)),
    );
  const expected = fingerprint(draft);
  const deadline = Date.now() + SAVE_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const saved = await client.getDocument(draft._id);
    if (fingerprint(saved as RawDocument | undefined) === expected) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error("Your last changes are still saving. Wait a moment, then publish again.");
}

/** Used when you publish: saves the draft under its private ID and removes the old versions. */
export async function publishPrivately(
  client: StudioClient,
  draft: RawDocument,
  published: RawDocument | null,
) {
  await waitUntilSaved(client, draft);

  const publishedId = draft._id.replace(/^drafts\./, "");
  const privateId = toPrivateId(publishedId);
  const moving = new Set([publishedId]);
  const referrers = (await fetchReferrers(client, [publishedId])).filter(
    ({_id}) => _id !== draft._id && _id !== publishedId,
  );

  const transaction = client.transaction();
  const copy = settleReferences(repoint(withoutSystemFields(draft), moving)) as RawDocument;
  transaction.create({...copy, _id: privateId});
  patchReferrers(transaction, referrers, moving);
  transaction.delete(draft._id);
  if (published) transaction.delete(publishedId);

  await transaction.commit({visibility: "sync"});
  return privateId;
}

/** Counts and sums that have to be the same before and after. */
const CHECK_QUERY = `{
  "records": count(*[_type in $types]),
  "brokenLinks": count(*[_type == "transactions" && (
    (defined(sender) && !defined(sender->_id)) ||
    (defined(receiver) && !defined(receiver->_id)) ||
    (defined(borrower) && !defined(borrower->_id))
  )]),
  "income": math::sum(*[_type == "transactions" && transactionType == "income"].transactionAmount),
  "expense": math::sum(*[_type == "transactions" && transactionType == "expense" && !coalesce(isBorrow, false)].transactionAmount),
  "lent": math::sum(*[_type == "transactions" && transactionType == "expense" && isBorrow == true].transactionAmount),
  "notes": math::sum(*[_type == "cashNotes"]{"v": denomination * (coalesce(bundles100, bundles, 0) * 100 + coalesce(bundles50, 0) * 50 + coalesce(looseNotes, 0))}.v),
  "trading": math::sum(*[_type == "tradingInvestment"].currentValue)
}`;

export type Totals = Record<string, number>;

export function fetchTotals(client: StudioClient) {
  return client.fetch<Totals>(CHECK_QUERY, {types: PRIVATE_TYPES}, {perspective: "published"});
}

export async function fetchExposed(client: StudioClient) {
  const documents = await client.fetch<RawDocument[]>(
    `*[_type in $types]`,
    {types: PRIVATE_TYPES},
    {perspective: "raw"},
  );
  return documents
    .filter(({_id}) => isExposedId(_id) && !_id.startsWith("versions."))
    .sort((a, b) => PRIVATE_TYPES.indexOf(a._type) - PRIVATE_TYPES.indexOf(b._type));
}

export async function moveAllToPrivate(client: StudioClient) {
  const before = await fetchTotals(client);
  const documents = await fetchExposed(client);
  if (documents.length > 0) await move(client, documents);
  const after = await fetchTotals(client);

  const changed = Object.keys(before).filter((key) => before[key] !== after[key]);
  return {moved: documents.length, changed, before, after};
}
