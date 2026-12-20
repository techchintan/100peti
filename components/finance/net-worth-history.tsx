"use client";

import {Area, AreaChart, CartesianGrid, XAxis, YAxis} from "recharts";

import {Amount} from "@/components/finance/page-shell";
import {ChartContainer, ChartTooltip, ChartTooltipContent} from "@/components/ui/chart";
import {formatMonth, type NetWorthMonth} from "@/lib/finance/net-worth-history";
import {formatInrCompact, formatInrSigned} from "@/lib/format";
import {cn} from "@/lib/utils";

const config = {total: {label: "Net worth", color: "var(--chart-cash)"}};

export function NetWorthHistory({months}: {months: NetWorthMonth[]}) {
  const last = months[months.length - 1];
  const previous = months[months.length - 2];
  const change = last.total - previous.total;

  return (
    <section className="panel">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b px-5 py-4">
        <h2 className="text-xl font-semibold">Net worth over time</h2>
        <p>
          <Amount className={cn("font-semibold", change < 0 ? "text-out" : "text-in")}>
            {formatInrSigned(change)}
          </Amount>{" "}
          <span className="text-muted-foreground">since {formatMonth(previous.month)}</span>
        </p>
      </div>
      <div className="px-5 py-5">
        <ChartContainer config={config} className="aspect-auto h-[260px] w-full">
          <AreaChart
            accessibilityLayer
            data={months.map((month) => ({...month, label: formatMonth(month.month)}))}
            margin={{top: 8, right: 8, bottom: 0, left: 0}}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              fontSize={13}
              minTickGap={16}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={13}
              width={68}
              tickFormatter={(value: number) => formatInrCompact(value)}
            />
            <ChartTooltip content={<ChartTooltipContent className="min-w-44" />} />
            <Area
              type="linear"
              dataKey="total"
              stroke="var(--color-total)"
              fill="var(--color-total)"
              fillOpacity={0.12}
              strokeWidth={2}
              dot={months.length <= 12 ? {r: 3} : false}
              activeDot={{r: 5}}
            />
          </AreaChart>
        </ChartContainer>
      </div>
    </section>
  );
}
