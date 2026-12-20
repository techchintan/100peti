"use client";

import {useMemo, useState} from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {formatInr, formatInrCompact, formatInrSigned, formatSaved} from "@/lib/format";
import {
  aggregateCashFlowTotals,
  buildDiwaliYearCashFlow,
  buildDiwaliYearMonthlyCashFlow,
  buildDiwaliYearWaterfall,
  buildFinancialYearCashFlow,
  buildFinancialYearMonthlyCashFlow,
  buildFinancialYearWaterfall,
  buildFyEndBalanceTrend,
  buildNetChangePeriods,
  buildRunningBalance,
  computeCashBalanceFromTransactions,
  filterTransactionsBeforeDate,
  getDiwaliYearOptions,
  getFinancialYearOptions,
  savingsRateFromTotals,
  type CashFlowPeriod,
  type CashFlowTransaction,
  type NetChangePeriod,
  type RunningBalancePoint,
  type WaterfallBar,
} from "@/lib/finance/chart-data";
import {cashFlowChartConfig} from "@/lib/finance/chart-theme";
import {
  describeDiwaliYearWindow,
  formatDiwaliYearLabel,
  getDiwaliYearStartDate,
} from "@/lib/finance/diwali-year";
import {formatFinancialYearLabel, getFinancialYearStartDate} from "@/lib/finance/financial-year";
import type {DashboardTotals} from "@/lib/finance/types";
import {cn} from "@/lib/utils";

import {EmptyChart, SegmentedControl} from "./chart-shell";
import {Amount} from "./page-shell";

type ChartView = "flow" | "net" | "balance" | "bridge" | "table";
type PeriodBasis = "fy" | "diwali";

const chartClass = "aspect-auto h-[300px] w-full sm:h-[340px]";
const margin = {top: 8, right: 8, bottom: 0, left: 0};

/** Shared axes, as plain objects because Recharts only recognises its own components. */
const xAxis = {
  dataKey: "label",
  tickLine: false,
  axisLine: false,
  tickMargin: 10,
  fontSize: 13,
  minTickGap: 12,
} as const;

const yAxis = {
  tickLine: false,
  axisLine: false,
  fontSize: 13,
  width: 68,
  tickFormatter: (value: number) => formatInrCompact(value),
} as const;

const savedLabel = (period: NetChangePeriod) =>
  formatSaved(period.income, period.savingsRate) ?? "No income";

const cursor = {fill: "var(--secondary)", opacity: 0.6};

function CashFlowChart({data}: {data: CashFlowPeriod[]}) {
  const hasLent = data.some((period) => period.lentMoney > 0);
  return (
    <ChartContainer config={cashFlowChartConfig} className={chartClass}>
      <BarChart accessibilityLayer data={data} margin={margin} barGap={2}>
        <CartesianGrid vertical={false} />
        <XAxis {...xAxis} />
        <YAxis {...yAxis} />
        <ChartTooltip cursor={cursor} content={<ChartTooltipContent className="min-w-44" />} />
        <ChartLegend content={<ChartLegendContent className="text-sm" />} />
        <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        <Bar dataKey="expense" fill="var(--color-expense)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        {hasLent ? (
          <Bar
            dataKey="lentMoney"
            fill="var(--color-lentMoney)"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
        ) : null}
      </BarChart>
    </ChartContainer>
  );
}

function NetChart({data}: {data: NetChangePeriod[]}) {
  return (
    <ChartContainer config={cashFlowChartConfig} className={chartClass}>
      <BarChart accessibilityLayer data={data} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis {...xAxis} />
        <YAxis {...yAxis} />
        <ReferenceLine y={0} stroke="var(--input)" />
        <ChartTooltip
          cursor={cursor}
          content={
            <ChartTooltipContent
              formatter={(value, _name, item) => (
                <div className="grid w-full grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                  <span className="text-muted-foreground">Net cash</span>
                  <span className="text-right font-medium">{formatInrSigned(Number(value))}</span>
                  <span className="text-muted-foreground">Income kept</span>
                  <span className="text-right font-medium">{savedLabel(item.payload)}</span>
                </div>
              )}
            />
          }
        />
        <Bar dataKey="netCash" radius={4} maxBarSize={36}>
          {data.map((entry) => (
            <Cell
              key={entry.sortKey}
              fill={entry.netCash >= 0 ? "var(--color-income)" : "var(--color-expense)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function BalanceChart({data}: {data: RunningBalancePoint[]}) {
  return (
    <ChartContainer config={cashFlowChartConfig} className={chartClass}>
      <AreaChart accessibilityLayer data={data} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis {...xAxis} />
        <YAxis {...yAxis} />
        <ChartTooltip content={<ChartTooltipContent className="min-w-40" />} />
        <Area
          type="linear"
          dataKey="balance"
          stroke="var(--color-balance)"
          fill="var(--color-balance)"
          fillOpacity={0.12}
          strokeWidth={2}
          dot={data.length === 1 ? {r: 4} : false}
          activeDot={{r: 5}}
        />
      </AreaChart>
    </ChartContainer>
  );
}

const bridgeColors: Record<WaterfallBar["kind"], string> = {
  start: "var(--chart-neutral)",
  end: "var(--chart-neutral)",
  positive: "var(--chart-income)",
  negative: "var(--chart-expense)",
};

function BridgeChart({data}: {data: WaterfallBar[]}) {
  return (
    <ChartContainer config={cashFlowChartConfig} className={chartClass}>
      <BarChart accessibilityLayer data={data} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis {...xAxis} interval={0} />
        <YAxis {...yAxis} />
        <ChartTooltip
          cursor={cursor}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value, name, item) => {
                if (name === "base") return null;
                const bar = item.payload as WaterfallBar;
                return (
                  <div className="grid w-full grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                    <span className="text-muted-foreground">{bar.label}</span>
                    <span className="text-right font-medium">{formatInr(Number(value))}</span>
                    <span className="text-muted-foreground">Balance after</span>
                    <span className="text-right font-medium">{formatInr(bar.total)}</span>
                  </div>
                );
              }}
            />
          }
        />
        <Bar dataKey="base" stackId="bridge" fill="transparent" />
        <Bar dataKey="amount" stackId="bridge" radius={4} maxBarSize={64}>
          {data.map((entry) => (
            <Cell
              key={entry.key}
              fill={entry.key === "lent" ? "var(--chart-lent)" : bridgeColors[entry.kind]}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function FlowTable({
  data,
  balances,
  periodHeading,
}: {
  data: NetChangePeriod[];
  balances: RunningBalancePoint[];
  periodHeading: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-right tabular-nums">
        <thead className="text-muted-foreground text-sm">
          <tr className="border-b [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
            <th className="text-left">{periodHeading}</th>
            <th>Income</th>
            <th>Expense</th>
            <th>Lent</th>
            <th>Net</th>
            <th>Income kept</th>
            <th>Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.map((row, index) => (
            <tr key={row.sortKey} className="[&>td]:px-3 [&>td]:py-2.5">
              <td className="text-left font-medium">{row.label}</td>
              <td className="amt">{formatInr(row.income)}</td>
              <td className="amt">{formatInr(row.expense)}</td>
              <td className="amt">{formatInr(row.lentMoney)}</td>
              <td className={cn("amt font-medium", row.netCash < 0 ? "text-out" : "text-in")}>
                {formatInrSigned(row.netCash)}
              </td>
              <td className="whitespace-nowrap">{savedLabel(row)}</td>
              <td className="amt">{formatInr(balances[index]?.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CashFlowCharts({
  transactions,
  totals,
}: {
  transactions: CashFlowTransaction[];
  totals: DashboardTotals;
}) {
  const [basis, setBasis] = useState<PeriodBasis>("fy");
  const [scope, setScope] = useState<string>("all");
  const [view, setView] = useState<ChartView>("flow");

  const yearOptions = useMemo(
    () =>
      basis === "fy" ? getFinancialYearOptions(transactions) : getDiwaliYearOptions(transactions),
    [basis, transactions],
  );

  const periods = useMemo(() => {
    if (basis === "fy") {
      return scope === "all"
        ? buildFinancialYearCashFlow(transactions)
        : buildFinancialYearMonthlyCashFlow(transactions, scope);
    }
    return scope === "all"
      ? buildDiwaliYearCashFlow(transactions)
      : buildDiwaliYearMonthlyCashFlow(transactions, scope);
  }, [basis, scope, transactions]);

  const netPeriods = useMemo(() => buildNetChangePeriods(periods), [periods]);
  const periodTotals = useMemo(() => aggregateCashFlowTotals(periods), [periods]);

  const balances = useMemo(() => {
    if (scope === "all") return buildFyEndBalanceTrend(periods);
    const startDate =
      basis === "fy" ? getFinancialYearStartDate(scope) : getDiwaliYearStartDate(scope);
    const opening = startDate
      ? computeCashBalanceFromTransactions(filterTransactionsBeforeDate(transactions, startDate))
      : 0;
    return buildRunningBalance(periods, opening);
  }, [basis, periods, scope, transactions]);

  const bridge = useMemo(() => {
    if (scope === "all") return [];
    return basis === "fy"
      ? buildFinancialYearWaterfall(transactions, scope)
      : buildDiwaliYearWaterfall(transactions, scope);
  }, [basis, scope, transactions]);

  const description =
    scope === "all"
      ? basis === "fy"
        ? "Every financial year, April to March."
        : "Diwali to Diwali, the way the khatavahi is kept for Chopda Pujan."
      : basis === "fy"
        ? `${formatFinancialYearLabel(scope)}, month by month.`
        : `${formatDiwaliYearLabel(scope)}, ${describeDiwaliYearWindow(scope)}.`;

  const views: {value: ChartView; label: string}[] = [
    {value: "flow", label: "In and out"},
    {value: "net", label: "Net"},
    {value: "balance", label: "Balance"},
    // The bridge needs one opening and one closing balance, so it only exists for a single year.
    ...(scope === "all" ? [] : [{value: "bridge" as const, label: "Opening to closing"}]),
    {value: "table", label: "Table"},
  ];

  function changeScope(next: string) {
    setScope(next);
    if (next === "all" && view === "bridge") setView("flow");
  }

  const figures = [
    {label: "Income", value: formatInr(periodTotals.income), tone: "text-in"},
    {label: "Expense", value: formatInr(periodTotals.expense), tone: "text-out"},
    {label: "Lent", value: formatInr(periodTotals.lentMoney), tone: "text-lent"},
    {
      label: "Net",
      value: formatInrSigned(periodTotals.netCash),
      tone: "",
      hint: formatSaved(periodTotals.income, savingsRateFromTotals(periodTotals)),
    },
    {label: "Cash at home now", value: formatInr(totals.cash), tone: ""},
  ];

  return (
    <section className="panel">
      <div className="flex flex-col gap-4 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Rokda cash flow</h2>
          <p className="text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SegmentedControl
            label="Year type"
            value={basis}
            onChange={(next) => {
              setBasis(next);
              changeScope("all");
            }}
            options={[
              {value: "fy", label: "Financial year"},
              {value: "diwali", label: "Diwali year"},
            ]}
          />
          <Select value={scope} onValueChange={changeScope}>
            <SelectTrigger className="min-w-36" aria-label="Year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All years</SelectItem>
              {yearOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-5 pt-5 sm:grid-cols-3 lg:grid-cols-5">
        {figures.map(({label, value, tone, hint}) => (
          <div key={label}>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd>
              <Amount className={cn("text-lg font-semibold", tone)}>{value}</Amount>
              {hint ? <span className="text-muted-foreground block text-sm">{hint}</span> : null}
            </dd>
          </div>
        ))}
      </dl>

      <div className="px-5 pt-5 pb-5">
        {periods.length === 0 ? (
          <EmptyChart message="No entries in this period." />
        ) : (
          <>
            <SegmentedControl
              label="Chart"
              value={view}
              onChange={setView}
              options={views}
              className="mb-5 w-fit"
            />
            {view === "flow" ? <CashFlowChart data={periods} /> : null}
            {view === "net" ? <NetChart data={netPeriods} /> : null}
            {view === "balance" ? <BalanceChart data={balances} /> : null}
            {view === "bridge" ? <BridgeChart data={bridge} /> : null}
            {view === "table" ? (
              <FlowTable
                data={netPeriods}
                balances={balances}
                periodHeading={scope === "all" ? "Year" : "Month"}
              />
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
