export type AssetKey = "cash" | "notes" | "trading" | "gold" | "lent";

export type PortfolioSummary = {
  cash: number;
  notesValue: number;
  notesCount: number;
  tradingValue: number;
  tradingInvested: number;
  tradingCount: number;
  goldValue: number;
  goldPurchase: number;
  goldCount: number;
  goldWeight: number;
};

/** Money lent out is still yours, so it counts here. It never counts as cash at home. */
export function getNetWorth(summary: PortfolioSummary, lentMoney: number) {
  return summary.cash + summary.notesValue + summary.tradingValue + summary.goldValue + lentMoney;
}

export function getTradingGain(summary: PortfolioSummary) {
  return summary.tradingValue - summary.tradingInvested;
}

export function getGoldGain(summary: PortfolioSummary) {
  return summary.goldValue - summary.goldPurchase;
}
