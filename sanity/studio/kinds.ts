import type {LucideIcon} from "lucide-react";
import {ArrowDownLeft, ArrowUpRight, HandCoins, Undo2} from "lucide-react";

import type {EntryKind} from "@/lib/finance/portfolio";

import styles from "./kinds.module.css";

export const KINDS: Record<EntryKind, {label: string; Icon: LucideIcon; className: string}> = {
  income: {label: "Income", Icon: ArrowDownLeft, className: styles.in},
  expense: {label: "Expense", Icon: ArrowUpRight, className: styles.out},
  lent: {label: "Lent", Icon: HandCoins, className: styles.lent},
  returnedLoan: {label: "Lent, returned", Icon: HandCoins, className: styles.lent},
  return: {label: "Returned", Icon: Undo2, className: styles.lent},
};

/** The three kinds someone can pick. Returns are recorded on the website. */
export const ENTRY_TEMPLATES = {
  income: "income-transaction",
  expense: "expense-transaction",
  lent: "lent-money-transaction",
} as const;

export type NewEntryKind = keyof typeof ENTRY_TEMPLATES;

export function isNewEntryKind(kind: EntryKind): kind is NewEntryKind {
  return kind in ENTRY_TEMPLATES;
}
