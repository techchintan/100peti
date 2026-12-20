import type {PortfolioSummary} from "@/lib/wealth";

import {getCashNoteValue} from "./cash-notes";
import type {GoldTotals} from "./gold";
import type {CashNote, DashboardTotals, RokdaTransactionLike, TradingInvestment} from "./types";

/**
 * Lending and getting it back isn't spending or earning. "Record return" marks both halves with
 * `returnedAt` and `isReturn`. Older returns are recognised by the words it used to write.
 */
const RETURNED_LOAN_PREFIX = "Lent cash (returned later)";
const RETURN_PREFIX = "Received back from";

const GROQ_IS_RETURN = `coalesce(isReturn, string::startsWith(coalesce(transactionDescription, ""), "${RETURN_PREFIX}"))`;
const GROQ_IS_RETURNED_LOAN = `(defined(returnedAt) || (!defined(isReturn) && string::startsWith(coalesce(transactionDescription, ""), "${RETURNED_LOAN_PREFIX}")))`;

/** GROQ filter: money earned, without loans coming back. */
export const GROQ_REGULAR_INCOME = `_type == "transactions" && transactionType == "income" && !${GROQ_IS_RETURN}`;

/** GROQ filter: money spent, without money lent. */
export const GROQ_REGULAR_EXPENSE = `_type == "transactions" && transactionType == "expense" && !coalesce(isBorrow, false) && !${GROQ_IS_RETURNED_LOAN}`;

/** GROQ filter: lent money still outstanding. */
export const GROQ_ACTIVE_LENT =
  '_type == "transactions" && transactionType == "expense" && isBorrow == true';

/** GROQ filter: both halves of every loan that came back. */
export const GROQ_RETURNED = `_type == "transactions" && ((transactionType == "income" && ${GROQ_IS_RETURN}) || (transactionType == "expense" && !coalesce(isBorrow, false) && ${GROQ_IS_RETURNED_LOAN}))`;

/** GROQ value: everything that came in less everything that went out, loans included. */
export const GROQ_CASH = `(
    math::sum(*[_type == "transactions" && transactionType == "income"].transactionAmount)
    - math::sum(*[_type == "transactions" && transactionType == "expense"].transactionAmount)
  )`;

export function isActiveLent(transaction: RokdaTransactionLike) {
  return transaction.transactionType === "expense" && Boolean(transaction.isBorrow);
}

/** `returnedLoan` went out and has come back. `return` is it coming back. */
export type EntryKind = "income" | "expense" | "lent" | "returnedLoan" | "return";

export function entryKind(transaction: RokdaTransactionLike): EntryKind {
  const description = transaction.transactionDescription ?? "";

  if (transaction.transactionType === "income") {
    return (transaction.isReturn ?? description.startsWith(RETURN_PREFIX)) ? "return" : "income";
  }
  if (isActiveLent(transaction)) return "lent";
  if (transaction.returnedAt) return "returnedLoan";
  // Entries saved on the website say outright that they aren't part of a return.
  return transaction.isReturn == null && description.startsWith(RETURNED_LOAN_PREFIX)
    ? "returnedLoan"
    : "expense";
}

export function isMoneyIn(kind: EntryKind) {
  return kind === "income" || kind === "return";
}

export type RokdaEntry = RokdaTransactionLike;

type Person = {name?: string | null} | null;

/** "Lent to Asha", "Asha to Home", whichever side is known, or null. */
export function entryParties(
  transaction: RokdaTransactionLike & {borrower?: Person; sender?: Person; receiver?: Person},
) {
  if (isActiveLent(transaction) || transaction.returnedAt) {
    return `Lent to ${transaction.borrower?.name || "someone"}`;
  }
  const sender = transaction.sender?.name;
  const receiver = transaction.receiver?.name;
  if (sender && receiver) return `${sender} to ${receiver}`;
  if (sender) return `From ${sender}`;
  if (receiver) return `To ${receiver}`;
  return null;
}

export function buildReturnedIncomeDescription(borrowerName: string, note?: string | null) {
  const base = `${RETURN_PREFIX} ${borrowerName}`;
  return note?.trim() ? `${base} — ${note.trim()}` : base;
}

const EMPTY_PORTFOLIO: PortfolioSummary = {
  cash: 0,
  notesValue: 0,
  notesCount: 0,
  tradingValue: 0,
  tradingInvested: 0,
  tradingCount: 0,
  goldValue: 0,
  goldPurchase: 0,
  goldCount: 0,
  goldWeight: 0,
};

export function normalizeDashboardTotals(
  totals?: Partial<DashboardTotals> | null,
): DashboardTotals {
  return {
    income: totals?.income ?? 0,
    expense: totals?.expense ?? 0,
    lentMoney: totals?.lentMoney ?? 0,
    cash: totals?.cash ?? 0,
  };
}

export function normalizePortfolio(
  portfolio?: Partial<PortfolioSummary> | null,
  cashFallback = 0,
  gold?: GoldTotals,
): PortfolioSummary {
  return {
    cash: portfolio?.cash ?? cashFallback,
    notesValue: portfolio?.notesValue ?? EMPTY_PORTFOLIO.notesValue,
    notesCount: portfolio?.notesCount ?? EMPTY_PORTFOLIO.notesCount,
    tradingValue: portfolio?.tradingValue ?? EMPTY_PORTFOLIO.tradingValue,
    tradingInvested: portfolio?.tradingInvested ?? EMPTY_PORTFOLIO.tradingInvested,
    tradingCount: portfolio?.tradingCount ?? EMPTY_PORTFOLIO.tradingCount,
    goldValue: gold?.value ?? EMPTY_PORTFOLIO.goldValue,
    goldPurchase: gold?.paid ?? EMPTY_PORTFOLIO.goldPurchase,
    goldCount: gold?.count ?? EMPTY_PORTFOLIO.goldCount,
    goldWeight: gold?.weight ?? EMPTY_PORTFOLIO.goldWeight,
  };
}

export function getActiveTradingInvestments(items?: TradingInvestment[] | null) {
  return (items ?? []).filter((item) => item.status !== "sold");
}

/** Use fetched note rows when portfolio GROQ returns no notes value. */
export function enrichWealthFromCashNotes(
  wealth: PortfolioSummary,
  cashNotes?: CashNote[] | null,
): PortfolioSummary {
  if (wealth.notesValue > 0) return wealth;

  const notes = cashNotes ?? [];
  if (notes.length === 0) return wealth;

  const notesValue = notes.reduce((sum, note) => sum + getCashNoteValue(note), 0);
  if (notesValue === 0) return wealth;

  return {
    ...wealth,
    notesValue,
    notesCount: notes.length,
  };
}
