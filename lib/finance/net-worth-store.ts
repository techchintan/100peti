import "server-only";

import {client} from "@/sanity/lib/client";
import {PRIVATE_PREFIX} from "@/sanity/private/private-ids";

import type {NetWorthMonth} from "./net-worth-history";

/** One record a month, so the last figure seen in a month is the one that stays. */
export async function saveNetWorthMonth(record: NetWorthMonth) {
  try {
    await client.createOrReplace({
      _id: `${PRIVATE_PREFIX}networth-${record.month}`,
      _type: "netWorthMonth",
      ...record,
    });
  } catch (error) {
    // The next visit saves it again, so a miss here costs nothing.
    console.error("Net worth history not saved:", error);
  }
}
