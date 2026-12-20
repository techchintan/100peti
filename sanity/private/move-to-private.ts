import type {useClient} from "sanity";

import {isExposedId, PRIVATE_PREFIX, PRIVATE_TYPES, toPrivateId} from "./private-ids";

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

/** Keeps a hidden copy of the originals inside the dataset, so nothing leaves Sanity. */
async function saveBackup(client: StudioClient, documents: RawDocument[]) {
  const _id = `${PRIVATE_PREFIX}backup-${new Date().toISOString().replace(/[^0-9]/g, "")}`;
  const content = documents.map((document) => JSON.stringify(document)).join("\n");
  await client.create({_id, _type: "recordBackup", count: documents.length, content});

  const saved = await client.getDocument(_id);
  if (saved?.content !== content) throw new Error("The backup didn't save, so nothing was moved.");
  return _id;
}

const sortKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (!isObject(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortKeys(value[key])]),
  );
};

/** Reads the moved records back and compares every field with the originals. */
async function countDifferences(client: StudioClient, originals: RawDocument[]) {
  const moving = new Set(originals.map(({_id}) => _id));
  const moved = await client.fetch<RawDocument[]>(
    `*[_id in $ids]`,
    {ids: originals.map(({_id}) => toPrivateId(_id))},
    {perspective: "raw"},
  );
  const movedById = new Map(moved.map((document) => [document._id, document]));
  const fingerprint = (document: RawDocument) =>
    JSON.stringify(sortKeys(withoutSystemFields(document)));

  return originals.filter((original) => {
    const expected = {
      ...(repoint(original, moving) as RawDocument),
      _id: toPrivateId(original._id),
    };
    const actual = movedById.get(expected._id);
    return !actual || fingerprint(actual) !== fingerprint(expected);
  }).length;
}

export type MoveResult = {
  moved: number;
  /** Records whose content isn't identical after the move. */
  different: number;
  /** Names of totals that changed. */
  changed: string[];
  stillExposed: number;
};

export async function moveAllToPrivate(client: StudioClient): Promise<MoveResult> {
  const documents = await fetchExposed(client);
  if (documents.length === 0) return {moved: 0, different: 0, changed: [], stillExposed: 0};

  const before = await fetchTotals(client);
  await saveBackup(client, documents);
  await move(client, documents);

  const [after, different, exposed] = await Promise.all([
    fetchTotals(client),
    countDifferences(client, documents),
    fetchExposed(client),
  ]);
  return {
    moved: documents.length,
    different,
    changed: Object.keys(before).filter((key) => before[key] !== after[key]),
    stillExposed: exposed.length,
  };
}
