import {useEffect, useState} from "react";
import {useClient, type SanityClient} from "sanity";

import {GROQ_ACTIVE_LENT, GROQ_REGULAR_EXPENSE, GROQ_REGULAR_INCOME} from "@/lib/finance/portfolio";

import {apiVersion} from "../../env";
import type {NewEntryKind} from "../kinds";

export type PersonRole = "sender" | "receiver" | "borrower";
type Person = {id: string; name: string; share: number};
export type UsualPeople = Record<NewEntryKind, Record<PersonRole, Person[]>>;

const ROLES: PersonRole[] = ["sender", "receiver", "borrower"];
/** Someone has to be in this share of recent entries before a new one is filled in for you. */
const USUAL_SHARE = 0.6;

type Row = Partial<Record<PersonRole, string | null>>;

const recent = (filter: string) =>
  `*[${filter}] | order(transactionDate desc)[0...80]{
    "sender": sender._ref, "receiver": receiver._ref, "borrower": borrower._ref
  }`;

const QUERY = `{
  "income": ${recent(GROQ_REGULAR_INCOME)},
  "expense": ${recent(GROQ_REGULAR_EXPENSE)},
  "lent": ${recent(GROQ_ACTIVE_LENT)},
  "people": *[_type == "intermediaries"]{_id, name}
}`;

function rank(rows: Row[], role: PersonRole, names: Map<string, string>): Person[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const id = row[role];
    if (id && names.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({id, name: names.get(id) ?? "", share: count / rows.length}));
}

export async function fetchUsualPeople(client: SanityClient): Promise<UsualPeople> {
  const data = await client.fetch<
    Record<NewEntryKind, Row[]> & {people: {_id: string; name?: string}[]}
  >(QUERY, {}, {perspective: "published"});
  const names = new Map(data.people.map(({_id, name}) => [_id, name || "Unnamed"]));
  const forKind = (rows: Row[]) =>
    Object.fromEntries(ROLES.map((role) => [role, rank(rows, role, names)])) as Record<
      PersonRole,
      Person[]
    >;
  return {
    income: forKind(data.income),
    expense: forKind(data.expense),
    lent: forKind(data.lent),
  };
}

const reference = (id: string) => ({_type: "reference" as const, _ref: id});

export function usualPerson(people: UsualPeople | null, kind: NewEntryKind, role: PersonRole) {
  const top = people?.[kind][role][0];
  return top && top.share >= USUAL_SHARE ? reference(top.id) : undefined;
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
