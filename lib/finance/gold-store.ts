import "server-only";

import {randomUUID} from "node:crypto";

import {GOLD_SETTINGS_ID} from "@/sanity/schema/goldSettings/id";
import {client} from "@/sanity/lib/client";
import {PRIVATE_PREFIX} from "@/sanity/private/private-ids";

import type {GoldInput, GoldRateInput} from "./gold-input";

const GOLD_ID_PREFIX = `${PRIVATE_PREFIX}gold-`;

export function isGoldId(id: string) {
  return /^(vault\.)?[A-Za-z0-9_-]{1,100}$/.test(id);
}

export async function goldItemExists(id: string) {
  if (!isGoldId(id)) return false;
  return client.fetch<boolean>(
    `count(*[_type == "goldWealth" && _id == $id]) > 0`,
    {id},
    {cache: "no-store"},
  );
}

function splitEmpty(input: GoldInput) {
  const entries = Object.entries(input);
  return {
    set: Object.fromEntries(entries.filter(([, value]) => value !== null)),
    unset: entries.filter(([, value]) => value === null).map(([key]) => key),
  };
}

export async function createGoldItem(input: GoldInput) {
  const _id = `${GOLD_ID_PREFIX}${randomUUID()}`;
  await client.create({_id, _type: "goldWealth", ...splitEmpty(input).set});
  return _id;
}

export async function updateGoldItem(id: string, input: GoldInput) {
  const {set, unset} = splitEmpty(input);
  await client.patch(id).set(set).unset(unset).commit();
}

async function deleteAssets(assetIds: string[]) {
  // The entry is already gone, so a leftover encrypted file is harmless. Log it and move on.
  const results = await Promise.allSettled(assetIds.map((assetId) => client.delete(assetId)));
  for (const result of results) {
    if (result.status === "rejected") console.error("Invoice file not deleted:", result.reason);
  }
}

export async function deleteGoldItem(id: string) {
  const assetIds = await client.fetch<string[] | null>(
    `*[_type == "goldWealth" && _id == $id][0].invoices[].file.asset._ref`,
    {id},
    {cache: "no-store"},
  );
  // A Studio draft of the same entry would otherwise bring it back.
  await client.transaction().delete(id).delete(`drafts.${id}`).commit();
  await deleteAssets((assetIds ?? []).filter(Boolean));
}

export type StoredInvoice = {
  name: string;
  contentType: string;
  fileKey: string;
  url: string;
  assetId: string;
};

export async function getStoredInvoice(id: string, key: string) {
  if (!isGoldId(id)) return null;
  return client.fetch<StoredInvoice | null>(
    `*[_type == "goldWealth" && _id == $id][0].invoices[_key == $key][0]{
      name,
      contentType,
      fileKey,
      "url": file.asset->url,
      "assetId": file.asset._ref
    }`,
    {id, key},
    {cache: "no-store"},
  );
}

export async function countInvoices(id: string) {
  return client.fetch<number>(
    `count(*[_type == "goldWealth" && _id == $id][0].invoices)`,
    {id},
    {cache: "no-store"},
  );
}

export async function addInvoice(
  id: string,
  invoice: {name: string; contentType: string; size: number; data: Buffer; fileKey: string},
) {
  const asset = await client.assets.upload("file", invoice.data, {
    filename: "invoice.bin",
    contentType: "application/octet-stream",
  });
  const key = randomUUID().replaceAll("-", "").slice(0, 16);

  try {
    await client
      .patch(id)
      .setIfMissing({invoices: []})
      .append("invoices", [
        {
          _key: key,
          _type: "goldInvoice",
          name: invoice.name,
          contentType: invoice.contentType,
          size: invoice.size,
          uploadedAt: new Date().toISOString(),
          fileKey: invoice.fileKey,
          file: {_type: "file", asset: {_type: "reference", _ref: asset._id}},
        },
      ])
      .commit();
  } catch (error) {
    await deleteAssets([asset._id]);
    throw error;
  }

  return key;
}

export async function removeInvoice(id: string, key: string, assetId: string) {
  await client
    .patch(id)
    .unset([`invoices[_key=="${key}"]`])
    .commit();
  await deleteAssets([assetId]);
}

export async function saveGoldRate(input: GoldRateInput, rateDate: string) {
  await client
    .transaction()
    .createIfNotExists({_id: GOLD_SETTINGS_ID, _type: "goldSettings"})
    .patch(GOLD_SETTINGS_ID, {set: {...input, rateDate}})
    .commit();
}
