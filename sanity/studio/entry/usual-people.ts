import {useEffect, useState} from "react";
import {useClient, type SanityClient} from "sanity";

import {GROQ_ACTIVE_LENT, GROQ_REGULAR_EXPENSE, GROQ_REGULAR_INCOME} from "@/lib/finance/portfolio";

import {
  rankPeople,
  RECENT_ENTRIES,
  usualPersonId,
  type PartyRow,
  type PersonRole,
  type UsualPeople,
} from "@/lib/records/usual-people";

import {apiVersion} from "../../env";
import type {NewEntryKind} from "../kinds";

const recent = (filter: string) =>
  `*[${filter}] | order(transactionDate desc)[0...${RECENT_ENTRIES}]{
    "sender": sender._ref, "receiver": receiver._ref, "borrower": borrower._ref
  }`;

const QUERY = `{
  "income": ${recent(GROQ_REGULAR_INCOME)},
  "expense": ${recent(GROQ_REGULAR_EXPENSE)},
  "lent": ${recent(GROQ_ACTIVE_LENT)},
  "people": *[_type == "intermediaries"]{_id, name}
}`;

export async function fetchUsualPeople(client: SanityClient): Promise<UsualPeople> {
  const {people, ...rows} = await client.fetch<
    Record<NewEntryKind, PartyRow[]> & {people: {_id: string; name?: string}[]}
  >(QUERY, {}, {perspective: "published"});
  return rankPeople(rows, people);
}

const reference = (id: string) => ({_type: "reference" as const, _ref: id});

export function usualPerson(people: UsualPeople | null, kind: NewEntryKind, role: PersonRole) {
  const id = usualPersonId(people, kind, role);
  return id ? reference(id) : undefined;
}

/** What a new entry starts with: who usually pays and who usually gets it. */
export async function usualParties(client: SanityClient, kind: NewEntryKind) {
  try {
    const people = await fetchUsualPeople(client);
    const sender = usualPerson(people, kind, "sender");
    const receiver = kind === "lent" ? undefined : usualPerson(people, kind, "receiver");
    return {...(sender && {sender}), ...(receiver && {receiver})};
  } catch (error) {
    // A new entry still opens, just with empty names.
    console.error("Couldn't look up the usual people:", error);
    return {};
  }
}

let cached: {at: number; people: Promise<UsualPeople>} | null = null;

export function useUsualPeople() {
  const client = useClient({apiVersion});
  const [people, setPeople] = useState<UsualPeople | null>(null);

  useEffect(() => {
    let active = true;
    if (!cached || Date.now() - cached.at > 60_000) {
      cached = {at: Date.now(), people: fetchUsualPeople(client)};
    }
    cached.people
      .then((value) => active && setPeople(value))
      .catch(() => {
        cached = null;
      });
    return () => {
      active = false;
    };
  }, [client]);

  return people;
}
