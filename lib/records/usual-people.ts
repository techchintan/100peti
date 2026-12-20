import type {WritableKind} from "./entry-input";

export type PersonRole = "sender" | "receiver" | "borrower";
export type RankedPerson = {id: string; name: string; share: number};
export type UsualPeople = Record<WritableKind, Record<PersonRole, RankedPerson[]>>;
export type PartyRow = Partial<Record<PersonRole, string | null>>;

const ROLES: PersonRole[] = ["sender", "receiver", "borrower"];
/** Someone has to be in this share of recent entries before a new one is filled in for you. */
const USUAL_SHARE = 0.6;
export const RECENT_ENTRIES = 80;

function rank(rows: PartyRow[], role: PersonRole, names: Map<string, string>): RankedPerson[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const id = row[role];
    if (id && names.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({id, name: names.get(id) ?? "", share: count / rows.length}));
}

/** Who usually pays and who usually gets it, for each kind of entry. Newest rows first. */
export function rankPeople(
  rows: Record<WritableKind, PartyRow[]>,
  people: {_id: string; name?: string | null}[],
): UsualPeople {
  const names = new Map(people.map(({_id, name}) => [_id, name || "Unnamed"]));
  const forKind = (kind: WritableKind) =>
    Object.fromEntries(
      ROLES.map((role) => [role, rank(rows[kind].slice(0, RECENT_ENTRIES), role, names)]),
    ) as Record<PersonRole, RankedPerson[]>;
  return {income: forKind("income"), expense: forKind("expense"), lent: forKind("lent")};
}

export function usualPersonId(people: UsualPeople | null, kind: WritableKind, role: PersonRole) {
  const top = people?.[kind][role][0];
  return top && top.share >= USUAL_SHARE ? top.id : null;
}
