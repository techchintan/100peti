import type {DocumentBadgeComponent, DocumentBadgeDescription} from "sanity";

import {entryKind, type EntryKind, type RokdaEntry} from "@/lib/finance/portfolio";

const badges: Record<EntryKind, DocumentBadgeDescription> = {
  income: {label: "Income", title: "Income", color: "success"},
  expense: {label: "Expense", title: "Expense", color: "danger"},
  lent: {label: "Lent", title: "Lent money", color: "warning"},
  returnedLoan: {label: "Lent, returned", title: "Lent money that came back", color: "primary"},
  return: {label: "Returned", title: "Lent money coming back", color: "primary"},
};

export const TransactionTypeBadge: DocumentBadgeComponent = (props) => {
  const document = (props.draft ?? props.published) as RokdaEntry | null;
  return document?.transactionType ? badges[entryKind(document)] : null;
};
