import {
  Amount,
  EmptyState,
  Figure,
  FigureStrip,
  PageHeader,
  StudioLink,
} from "@/components/finance/page-shell";
import {getTradingPageData} from "@/lib/finance/data";
import {getActiveTradingInvestments} from "@/lib/finance/portfolio";
import type {TradingInvestment} from "@/lib/finance/types";
import {formatDate, formatInr, formatInrSigned, formatPercent} from "@/lib/format";
import {cn} from "@/lib/utils";
import {getTradingGain} from "@/lib/wealth";

export const dynamic = "force-dynamic";
export const metadata = {title: "Trading"};

const STUDIO_HREF = "/studio/structure/tradingInvestment";

const assetLabels: Record<string, string> = {
  stock: "Stock",
  "mutual-fund": "Mutual fund",
  etf: "ETF",
  bond: "Bond or FD",
  other: "Other",
};

const percentOf = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export default async function TradingInvestmentPage() {
  const {holdings, summary} = await getTradingPageData();

  const active = getActiveTradingInvestments(holdings);
  const sold = holdings.filter((holding) => holding.status === "sold");
  const gain = getTradingGain(summary);

  return (
    <>
      <PageHeader title="Trading" description="Stocks, funds, bonds and other investments.">
        <StudioLink href={STUDIO_HREF}>Add holding in Studio</StudioLink>
      </PageHeader>

      {holdings.length === 0 ? (
        <EmptyState
          title="No investments yet"
          description="Add a holding with what you invested and what it is worth now."
        >
          <StudioLink href={STUDIO_HREF}>Add holding in Studio</StudioLink>
        </EmptyState>
      ) : (
        <>
          <FigureStrip>
            <Figure label="Worth now">
              <Amount>{formatInr(summary.tradingValue)}</Amount>
            </Figure>
            <Figure label="Invested">
              <Amount>{formatInr(summary.tradingInvested)}</Amount>
            </Figure>
            <Figure
              label={gain < 0 ? "Loss" : "Gain"}
              tone={gain < 0 ? "out" : "in"}
              hint={formatPercent(percentOf(gain, summary.tradingInvested))}
            >
              <Amount>{formatInrSigned(gain)}</Amount>
            </Figure>
            <Figure label="Active holdings">{active.length}</Figure>
          </FigureStrip>

          <HoldingList title="Active" holdings={active} total={summary.tradingValue} />
          {sold.length > 0 ? <HoldingList title="Sold or closed" holdings={sold} /> : null}
        </>
      )}
    </>
  );
}

function HoldingList({
  title,
  holdings,
  total,
}: {
  title: string;
  holdings: TradingInvestment[];
  total?: number;
}) {
  const scale = Math.max(...holdings.flatMap((h) => [h.investedAmount, h.currentValue]), 1);

  return (
    <section className="panel mb-6">
      <h2 className="border-b px-5 py-4 text-xl font-semibold">{title}</h2>
      {holdings.length === 0 ? (
        <p className="text-muted-foreground px-5 py-8">No active holdings.</p>
      ) : (
        <ul className="divide-y">
          {holdings.map((holding) => {
            const loss = holding.gainLoss < 0;
            return (
              <li
                key={holding._id}
                className="grid gap-x-8 gap-y-4 px-5 py-5 md:grid-cols-[1fr_1fr_auto] md:items-center"
              >
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold">{holding.name}</h3>
                  <p className="text-muted-foreground text-sm">
                    {[
                      holding.assetType ? (assetLabels[holding.assetType] ?? "Other") : null,
                      holding.platform,
                      holding.purchaseDate ? `since ${formatDate(holding.purchaseDate)}` : null,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  {holding.notes ? <p className="mt-1 text-sm">{holding.notes}</p> : null}
                </div>

                <dl className="space-y-2 text-sm">
                  <Bar label="Invested" value={holding.investedAmount} scale={scale} muted />
                  <Bar label="Worth now" value={holding.currentValue} scale={scale} />
                </dl>

                <div className="md:min-w-32 md:text-right">
                  <Amount className={cn("text-lg font-semibold", loss ? "text-out" : "text-in")}>
                    {formatInrSigned(holding.gainLoss)}
                  </Amount>
                  <p className="text-muted-foreground text-sm">
                    {formatPercent(percentOf(holding.gainLoss, holding.investedAmount))}
                    {total
                      ? `, ${percentOf(holding.currentValue, total).toFixed(0)}% of total`
                      : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Bar({
  label,
  value,
  scale,
  muted = false,
}: {
  label: string;
  value: number;
  scale: number;
  muted?: boolean;
}) {
  return (
    <div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">{label}</dt>
        <dd>
          <Amount className="font-medium">{formatInr(value)}</Amount>
        </dd>
      </div>
      <div aria-hidden className="bg-secondary mt-1 h-1.5 overflow-hidden rounded-full">
        <div
          className="h-full rounded-full"
          style={{
            width: `${(value / scale) * 100}%`,
            background: muted ? "var(--chart-neutral)" : "var(--chart-trading)",
          }}
        />
      </div>
    </div>
  );
}
