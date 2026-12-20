import "server-only";

import {client} from "@/sanity/lib/client";

import {
  parseCashNoteInput,
  parseHoldingInput,
  parseNoteInput,
  parsePersonInput,
  type CashNoteInput,
  type PersonInput,
} from "./record-inputs";

type Fields = Record<string, unknown>;
type Parsed = {ok: true; data: Fields} | {ok: false; errors: Partial<Record<string, string>>};

type RecordType = {
  documentType: string;
  parse: (raw: unknown, today: string) => Parsed;
  /** Field errors that need a look at what's already saved. */
  findClash?: (data: Fields, id: string | null) => Promise<Record<string, string> | null>;
  /** Old fields the new ones replace. */
  replaces?: string[];
  /** Why this record can't be deleted, or null. */
  findUse?: (id: string) => Promise<string | null>;
};

const count = (query: string, params: Record<string, unknown>) =>
  client.fetch<number>(`count(*[${query}])`, params, {cache: "no-store"});

/** Everything the website can add, edit and delete besides Rokda and gold. */
export const RECORD_TYPES: Record<string, RecordType> = {
  "new-notes": {
    documentType: "cashNotes",
    parse: parseCashNoteInput,
    replaces: ["bundles", "quantity"],
    async findClash(data, id) {
      const {denomination} = data as CashNoteInput;
      const same = await count(
        `_type == "cashNotes" && denomination == $denomination && _id != $id`,
        {denomination, id: id ?? ""},
      );
      return same > 0
        ? {denomination: `₹${denomination} notes are already in the list. Edit that one`}
        : null;
    },
  },
  holdings: {documentType: "tradingInvestment", parse: parseHoldingInput},
  notes: {documentType: "note", parse: parseNoteInput},
  people: {
    documentType: "intermediaries",
    parse: parsePersonInput,
    async findClash(data, id) {
      const {name} = data as PersonInput;
      const same = await count(
        `_type == "intermediaries" && lower(name) == lower($name) && _id != $id`,
        {name, id: id ?? ""},
      );
      return same > 0 ? {name: `${name} is already in your list`} : null;
    },
    async findUse(id) {
      const used = await count(`references($id)`, {id});
      if (used === 0) return null;
      return `${used} Rokda ${used === 1 ? "entry uses" : "entries use"} this person, so they can't be deleted.`;
    },
  },
};
