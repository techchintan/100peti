/**
 * The dataset is public, but Sanity only shows a document whose ID contains a dot to someone
 * signed in or holding a token. So every personal record lives under "vault.".
 */
export const PRIVATE_PREFIX = "vault.";
const DRAFT_PREFIX = "drafts.";

export const PRIVATE_TYPES = [
  // People first: other records point to them, so they have to exist first.
  "intermediaries",
  "transactions",
  "cashNotes",
  "tradingInvestment",
  "goldWealth",
  "note",
  "netWorthMonth",
];

export function isPrivateType(type: string) {
  return PRIVATE_TYPES.includes(type);
}

/** Drafts are always hidden, so only a published ID without the prefix is exposed. */
export function isExposedId(id: string) {
  return !id.replace(DRAFT_PREFIX, "").startsWith(PRIVATE_PREFIX);
}

/** "abc" becomes "vault.abc", and "drafts.abc" becomes "drafts.vault.abc". */
export function toPrivateId(id: string) {
  if (!isExposedId(id)) return id;
  return id.startsWith(DRAFT_PREFIX)
    ? `${DRAFT_PREFIX}${PRIVATE_PREFIX}${id.slice(DRAFT_PREFIX.length)}`
    : `${PRIVATE_PREFIX}${id}`;
}
