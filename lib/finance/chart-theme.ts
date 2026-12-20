import type {ChartConfig} from "@/components/ui/chart";

/** Colours live in globals.css so light and dark each get their own checked steps. */
export const cashFlowChartConfig = {
  income: {label: "Income", color: "var(--chart-income)"},
  expense: {label: "Expense", color: "var(--chart-expense)"},
  lentMoney: {label: "Lent", color: "var(--chart-lent)"},
  netCash: {label: "Net cash", color: "var(--chart-notes)"},
  balance: {label: "Balance", color: "var(--chart-notes)"},
} satisfies ChartConfig;
