import {Amount} from "@/components/finance/page-shell";
import {
  formatGrams,
  formatTola,
  GOLD_PURITIES,
  GOLD_TYPES,
  purityFraction,
  tolaGrams,
  type GoldSettings,
  type GoldTotals,
} from "@/lib/finance/gold";
import {formatDate, formatInr, formatInrSigned, formatPercent} from "@/lib/format";
import {cn} from "@/lib/utils";

import {RateDialog} from "./rate-dialog";

const STALE_AFTER_DAYS = 7;

const typeColors = {ornament: "var(--chart-gold)", bullion: "var(--chart-neutral)"};

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function GoldSummary({
  totals,
  settings,
  today,
}: {
  totals: GoldTotals;
  settings: GoldSettings;
  today: string;
}) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:mb-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="panel flex flex-col">
        <div className="px-5 pt-5 pb-6">
          <h2 className="text-muted-foreground">Total weight</h2>
          <p className="figure-wide text-4xl leading-tight font-semibold tabular-nums sm:text-5xl">
            {formatGrams(totals.weight)}
          </p>
          <p className="text-brass text-xl font-medium tabular-nums">
            {formatTola(totals.weight, settings.tolaStandard)}
          </p>

          {totals.weight > 0 ? (
            <>
              <div aria-hidden className="mt-5 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
                {GOLD_TYPES.filter(({value}) => totals.weightByType[value] > 0).map(({value}) => (
                  <div
                    key={value}
                    style={{
                      width: `${(totals.weightByType[value] / totals.weight) * 100}%`,
                      background: typeColors[value],
                    }}
                  />
                ))}
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1">
                {GOLD_TYPES.map(({value, plural}) => (
                  <li key={value} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-[2px]"
                      style={{background: typeColors[value]}}
                    />
                    {plural}
                    <span className="text-muted-foreground tabular-nums">
                      {formatGrams(totals.weightByType[value])}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>

        <dl className="mt-auto grid grid-cols-2 gap-x-6 gap-y-3 border-t px-5 py-4 sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground text-sm">Worth today</dt>
            <dd>
              <Amount className="text-xl font-semibold">{formatInr(totals.value)}</Amount>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-sm">Paid</dt>
            <dd>
              <Amount className="text-xl font-semibold">{formatInr(totals.paid)}</Amount>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-sm">{totals.gain < 0 ? "Loss" : "Gain"}</dt>
            <dd>
              <Amount
                className={cn(
                  "text-xl font-semibold",
                  totals.gain < 0 ? "text-out" : totals.gain > 0 && "text-in",
                )}
              >
                {formatInrSigned(totals.gain)}
              </Amount>
              {totals.paid > 0 && totals.gain !== 0 ? (
                <span className="text-muted-foreground ml-2 text-sm">
                  {formatPercent((totals.gain / totals.paid) * 100)}
                </span>
              ) : null}
            </dd>
          </div>
          {totals.atCost ? (
            <p className="text-muted-foreground col-span-full text-sm">
              Items count at the price you paid until you set a gold rate.
            </p>
          ) : null}
        </dl>
      </section>

      <RatePanel settings={settings} today={today} />
    </div>
  );
}

function RatePanel({settings, today}: {settings: GoldSettings; today: string}) {
  const {ratePer10g, rateDate, tolaStandard} = settings;
  const age = rateDate ? daysBetween(rateDate, today) : null;

  return (
    <section className="bg-brass-soft flex flex-col rounded-xl px-5 pt-5 pb-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-medium">24K gold rate</h2>
          <p className="text-sm opacity-75">
            {rateDate ? `Set on ${formatDate(rateDate)}` : "Not set yet"}
          </p>
        </div>
        <RateDialog settings={settings} />
      </div>

      {ratePer10g ? (
        <>
          <dl className="my-6 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm opacity-75">10 grams</dt>
              <dd className="text-2xl font-semibold tabular-nums xl:text-3xl">
                {formatInr(ratePer10g)}
              </dd>
            </div>
            <div>
              <dt className="text-sm opacity-75">1 tola ({tolaGrams(tolaStandard)} g)</dt>
              <dd className="text-2xl font-semibold tabular-nums xl:text-3xl">
                {formatInr((ratePer10g / 10) * tolaGrams(tolaStandard))}
              </dd>
            </div>
          </dl>
          <dl className="mt-auto grid grid-cols-3 gap-4 border-t border-current/15 pt-3">
            {GOLD_PURITIES.filter(({karat}) => karat < 24).map(({value, label}) => (
              <div key={value}>
                <dt className="text-sm opacity-75">{label}, 10 g</dt>
                <dd className="font-medium tabular-nums">
                  {formatInr(ratePer10g * purityFraction(value))}
                </dd>
              </div>
            ))}
          </dl>
          {age != null && age > STALE_AFTER_DAYS ? (
            <p className="mt-3 text-sm font-medium">
              This rate is {age} days old. Update it for a true value.
            </p>
          ) : null}
        </>
      ) : (
        <p className="mt-4 max-w-[38ch]">
          Enter today&apos;s rate from your jeweller. Every item is then valued by its weight and
          purity.
        </p>
      )}
    </section>
  );
}
