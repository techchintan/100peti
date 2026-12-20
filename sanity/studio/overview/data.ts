import {useCallback, useEffect, useState} from "react";
import {useClient} from "sanity";

import {
  DEFAULT_GOLD_SETTINGS,
  summariseGold,
  type GoldItem,
  type GoldSettings,
} from "@/lib/finance/gold";
import {
  normalizeDashboardTotals,
  normalizePortfolio,
  type RokdaEntry,
} from "@/lib/finance/portfolio";
import type {DashboardTotals} from "@/lib/finance/types";
import {getNetWorth, type PortfolioSummary} from "@/lib/wealth";
import {apiVersion} from "@/sanity/env";
import {PRIVATE_TYPES} from "@/sanity/private/private-ids";
import {DASHBOARD_TOTALS, GOLD_SETTINGS, GOLD_WEALTH, PORTFOLIO_SUMMARY} from "@/sanity/queries";

type Named = {name?: string | null} | null;
export type OverviewEntry = RokdaEntry & {
  _id: string;
  transactionDate?: string;
  sender: Named;
  receiver: Named;
  borrower: Named;
};
export type OverviewDraft = {_id: string; _type: string; label?: string; amount?: number};

const ENTRY = `{
  _id, transactionDate, transactionAmount, transactionType, isBorrow, returnedAt, isReturn,
  transactionDescription, borrower->{name}, sender->{name}, receiver->{name}
}`;

const PUBLISHED = `{
  "totals": ${DASHBOARD_TOTALS},
  "portfolio": ${PORTFOLIO_SUMMARY},
  "gold": ${GOLD_WEALTH},
  "goldSettings": ${GOLD_SETTINGS},
  "entryCount": count(*[_type == "transactions"]),
  "latest": *[_type == "transactions"] | order(transactionDate desc, _createdAt desc)[0...7]${ENTRY},
  "lent": *[_type == "transactions" && isBorrow == true] | order(transactionDate asc)${ENTRY},
  "oldestCount": *[_type == "cashNotes"] | order(lastCounted asc)[0].lastCounted,
  "tradingUpdated": *[_type == "tradingInvestment" && status == "active"]
    | order(_updatedAt asc)[0]._updatedAt
}`;

const DRAFTS = `*[_id in path("drafts.**") && _type in $types] | order(_updatedAt desc) {
  _id, _type,
  "label": coalesce(transactionDescription, title, name, itemName),
  "amount": coalesce(transactionAmount, amount)
}`;

type Published = {
  totals: DashboardTotals;
  portfolio: PortfolioSummary;
  gold: GoldItem[];
  goldSettings: Partial<GoldSettings> | null;
  entryCount: number;
  latest: OverviewEntry[];
  lent: OverviewEntry[];
  oldestCount: string | null;
  tradingUpdated: string | null;
};

function toOverview(page: Published, drafts: OverviewDraft[]) {
  const settings = {...DEFAULT_GOLD_SETTINGS, ...page.goldSettings};
  const gold = summariseGold(page.gold, settings);
  const totals = normalizeDashboardTotals(page.totals);
  const wealth = normalizePortfolio(page.portfolio, totals.cash, gold);
  return {
    drafts,
    entryCount: page.entryCount,
    goldCount: gold.count,
    goldRateDate: settings.ratePer10g ? settings.rateDate : null,
    latest: page.latest,
    lent: page.lent,
    netWorth: getNetWorth(wealth, totals.lentMoney),
    oldestCount: page.oldestCount,
    totals,
    tradingUpdated: page.tradingUpdated,
    wealth,
  };
}

export type Overview = ReturnType<typeof toOverview>;

/** The same sums as the website, refreshed whenever a record changes. */
export function useOverview() {
  const client = useClient({apiVersion});
  const [overview, setOverview] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [page, drafts] = await Promise.all([
        client.fetch<Published>(PUBLISHED, {}, {perspective: "published"}),
        client.fetch<OverviewDraft[]>(DRAFTS, {types: PRIVATE_TYPES}, {perspective: "raw"}),
      ]);
      setOverview(toOverview(page, drafts));
      setFailed(false);
    } catch (error) {
      console.error("Overview didn't load:", error);
      setFailed(true);
    }
  }, [client]);

  useEffect(() => {
    let timer = setTimeout(load, 0);
    const changes = client
      .listen(
        "*[_type in $types]",
        {types: PRIVATE_TYPES},
        {
          includeResult: false,
          visibility: "query",
        },
      )
      .subscribe({
        next: () => {
          clearTimeout(timer);
          timer = setTimeout(load, 400);
        },
        // Live updates are a bonus. The figures are still right when the page opens.
        error: (error) => console.warn("Overview won't refresh by itself:", error),
      });
    return () => {
      clearTimeout(timer);
      changes.unsubscribe();
    };
  }, [client, load]);

  return {overview, failed, reload: load};
}
