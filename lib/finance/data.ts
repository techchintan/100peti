import "server-only";

import {after} from "next/server";

import type {ROKDA_TRANSACTIONS_RESULT} from "@/sanity.types";
import {requireSession} from "@/lib/auth";
import {todayInIndia} from "@/lib/format";
import {toNote, type StoredNote} from "@/lib/notebook";
import {getNetWorth, getTradingGain, type PortfolioSummary} from "@/lib/wealth";
import type {PersonOption} from "@/lib/records/people";
import {fetchFresh} from "@/sanity/lib/fetch";
import {PRIVATE_TYPES} from "@/sanity/private/private-ids";
import {
  GOLD_PAGE,
  HOME_PAGE,
  NEW_NOTES_PAGE,
  NOTES,
  PEOPLE_PAGE,
  ROKDA_PAGE,
  TRADING_PAGE,
} from "@/sanity/queries";

import {buildLentByPerson, toCashFlowTransactions} from "./chart-data";
import {DEFAULT_GOLD_SETTINGS, summariseGold, type GoldItem, type GoldSettings} from "./gold";
import {
  isSameMonthRecord,
  toNetWorthMonth,
  withCurrentMonth,
  type NetWorthMonth,
} from "./net-worth-history";
import {saveNetWorthMonth} from "./net-worth-store";
import {enrichWealthFromCashNotes, normalizeDashboardTotals, normalizePortfolio} from "./portfolio";
import type {
  CashNote,
  DashboardTotals,
  NotesPortfolioSummary,
  Person,
  TradingInvestment,
} from "./types";

type Transactions = ROKDA_TRANSACTIONS_RESULT;

type GoldPage = {
  gold: GoldItem[] | null;
  goldSettings: Partial<GoldSettings> | null;
};

function readGold({gold, goldSettings}: GoldPage) {
  const settings: GoldSettings = {
    ratePer10g: goldSettings?.ratePer10g ?? DEFAULT_GOLD_SETTINGS.ratePer10g,
    rateDate: goldSettings?.rateDate ?? DEFAULT_GOLD_SETTINGS.rateDate,
    tolaStandard: goldSettings?.tolaStandard ?? DEFAULT_GOLD_SETTINGS.tolaStandard,
  };
  return {items: gold ?? [], settings};
}

export async function getHomePageData() {
  await requireSession();

  const page = await fetchFresh<
    GoldPage & {
      transactions: Transactions | null;
      people: PersonOption[] | null;
      totals: DashboardTotals;
      portfolio: PortfolioSummary;
      cashNotes: CashNote[] | null;
      notes: StoredNote[] | null;
      exposedRecords: number;
      history: NetWorthMonth[] | null;
    }
  >(HOME_PAGE, {type: "all", privateTypes: PRIVATE_TYPES});

  const gold = readGold(page);
  const goldTotals = summariseGold(gold.items, gold.settings);
  const totals = normalizeDashboardTotals(page.totals);
  const wealth = enrichWealthFromCashNotes(
    normalizePortfolio(page.portfolio, totals.cash, goldTotals),
    page.cashNotes,
  );

  // The month being lived in is kept up to date, then left as it was when the next one starts.
  const currentMonth = toNetWorthMonth(todayInIndia().slice(0, 7), {
    cash: wealth.cash,
    notes: wealth.notesValue,
    trading: wealth.tradingValue,
    gold: wealth.goldValue,
    lent: totals.lentMoney,
  });
  const saved = page.history ?? [];
  if (
    !isSameMonthRecord(
      saved.find(({month}) => month === currentMonth.month),
      currentMonth,
    )
  ) {
    after(() => saveNetWorthMonth(currentMonth));
  }

  return {
    wealth,
    totals,
    goldTotals,
    goldSettings: gold.settings,
    cashFlow: toCashFlowTransactions(page.transactions),
    entryContext: {
      entries: page.transactions ?? [],
      people: page.people ?? [],
      cash: totals.cash,
      today: todayInIndia(),
    },
    recent: (page.transactions ?? []).slice(0, 6),
    lentByPerson: buildLentByPerson(page.transactions),
    openNotes: (page.notes ?? []).map(toNote).filter((note) => !note.isDone),
    exposedRecords: page.exposedRecords,
    history: withCurrentMonth(saved, currentMonth),
    netWorth: getNetWorth(wealth, totals.lentMoney),
    tradingGain: getTradingGain(wealth),
  };
}

export async function getRokdaPageData() {
  await requireSession();
  const page = await fetchFresh<{
    transactions: Transactions | null;
    people: PersonOption[] | null;
    totals: DashboardTotals;
  }>(ROKDA_PAGE, {type: "all"});
  const totals = normalizeDashboardTotals(page.totals);
  return {
    totals,
    entryContext: {
      entries: page.transactions ?? [],
      people: page.people ?? [],
      cash: totals.cash,
      today: todayInIndia(),
    },
  };
}

export async function getPeoplePageData() {
  await requireSession();
  return (await fetchFresh<Person[] | null>(PEOPLE_PAGE)) ?? [];
}

export async function getNotesPageData() {
  await requireSession();
  const page = await fetchFresh<{cashNotes: CashNote[] | null; portfolio: NotesPortfolioSummary}>(
    NEW_NOTES_PAGE,
  );
  return {notes: page.cashNotes ?? [], portfolio: page.portfolio};
}

export async function getTradingPageData() {
  await requireSession();
  const page = await fetchFresh<{
    holdings: TradingInvestment[] | null;
    portfolio: PortfolioSummary;
  }>(TRADING_PAGE);
  return {holdings: page.holdings ?? [], summary: normalizePortfolio(page.portfolio)};
}

export async function getGoldPageData() {
  await requireSession();
  return readGold(await fetchFresh<GoldPage>(GOLD_PAGE));
}

export async function getNotebookPageData() {
  await requireSession();
  return ((await fetchFresh<StoredNote[] | null>(NOTES)) ?? []).map(toNote);
}
