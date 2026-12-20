import "server-only";

import {client} from "./client";

/** Reads straight from the API, not the CDN, so a page is right the moment after a save. */
export function fetchFresh<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
  return client.fetch<T>(query, params, {cache: "no-store"});
}

/** For things that rarely change, like the family name. Refreshed at most once an hour. */
export function fetchCached<T>(query: string): Promise<T> {
  return client.fetch<T>(query, {}, {next: {revalidate: 3600}});
}
