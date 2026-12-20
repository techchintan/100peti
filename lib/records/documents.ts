import "server-only";

import type {Transaction} from "@sanity/client";

import {client} from "@/sanity/lib/client";
import {PRIVATE_PREFIX} from "@/sanity/private/private-ids";

export type StoredDocument = {_id: string; _type: string; _rev: string} & Record<string, unknown>;

const isDocumentId = (id: string) => /^(vault\.)?[A-Za-z0-9_-]{1,100}$/.test(id);
const isFormKey = (key: unknown): key is string =>
  typeof key === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key);

/**
 * The form picks the ID before it saves, so sending the same form twice, after a lost connection
 * or a double tap, can't create two records.
 */
export function newPrivateId(key: unknown) {
  return isFormKey(key) ? `${PRIVATE_PREFIX}${key}` : null;
}

export function isAlreadySaved(error: unknown) {
  return (error as {statusCode?: number} | null)?.statusCode === 409;
}

/** The record and, if Studio has a half-finished edit of it, that draft too. */
export async function getVersions<T extends StoredDocument>(type: string, id: string) {
  if (!isDocumentId(id)) return null;
  const versions = await client.fetch<T[]>(
    `*[_type == $type && _id in [$id, "drafts." + $id]]`,
    {type, id},
    {perspective: "raw", cache: "no-store"},
  );
  const published = versions.find((version) => version._id === id);
  return published ? {published, all: versions} : null;
}

export function splitEmpty(fields: Record<string, unknown>) {
  const entries = Object.entries(fields);
  return {
    set: Object.fromEntries(entries.filter(([, value]) => value != null)),
    unset: entries.filter(([, value]) => value == null).map(([key]) => key),
  };
}

/** Changes every version, so publishing an old draft later can't undo the edit. */
export function patchVersions(
  transaction: Transaction,
  versions: StoredDocument[],
  fields: Record<string, unknown>,
) {
  const {set, unset} = splitEmpty(fields);
  for (const version of versions) {
    // Only if nothing else changed it since it was read.
    transaction.patch(version._id, {ifRevisionID: version._rev, set, unset});
  }
}

export function deleteVersions(transaction: Transaction, id: string) {
  transaction.delete(`drafts.${id}`).delete(id);
}
