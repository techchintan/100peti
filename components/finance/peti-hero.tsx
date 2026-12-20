import Link from "next/link";

import {Amount} from "@/components/finance/page-shell";
import {formatInr, formatNumber} from "@/lib/format";
import type {AssetKey} from "@/lib/wealth";

const CRORE = 1e7;
const BOXES = 100;

export type Holding = {
  key: AssetKey;
  label: string;
  href: string;
  value: number;
  note: React.ReactNode;
};

/** Paints one box with the holdings that fall inside it, left to right. */
function boxBackground(index: number, segments: {key: AssetKey; from: number; to: number}[]) {
  const stops: string[] = [];
  let edge = 0;

  for (const {key, from, to} of segments) {
    const start = Math.max(from - index, 0);
    const end = Math.min(to - index, 1);
    if (end <= start) continue;
    stops.push(`var(--chart-${key}) ${start * 100}% ${end * 100}%`);
    edge = end;
  }

  if (stops.length === 0) return undefined;
  if (edge < 1) stops.push(`transparent ${edge * 100}%`);
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export function PetiHero({netWorth, holdings}: {netWorth: number; holdings: Holding[]}) {
  // 100 boxes of one lakh until the first crore, then every box holds more.
  const crores = Math.max(1, Math.ceil(netWorth / CRORE));
  const boxValue = (crores * CRORE) / BOXES;

  const positive = holdings.filter((holding) => holding.value > 0);
  const positiveTotal = positive.reduce((sum, holding) => sum + holding.value, 0);
  const scale = positiveTotal > 0 ? Math.max(netWorth, 0) / positiveTotal : 0;

  const segments: {key: AssetKey; from: number; to: number}[] = [];
  let cursor = 0;
  for (const {key, value} of positive) {
    const width = (value * scale) / boxValue;
    segments.push({key, from: cursor, to: cursor + width});
    cursor += width;
  }

  const petiCount = netWorth / 1e5;
  const petiGoal = crores * BOXES;

  return (
    <section className="dark text-foreground bg-enamel overflow-hidden rounded-xl">
      <div className="px-5 pt-6 pb-7 sm:px-8 sm:pt-8">
        <div className="flex flex-col gap-x-8 gap-y-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-lg text-white/75">Net worth</h1>
            <Amount className="figure-wide block text-4xl leading-tight font-semibold text-white sm:text-6xl">
              {formatInr(netWorth)}
            </Amount>
          </div>
          <p className="text-white/75 sm:text-right">
            <span className="block text-xl font-medium text-[#f0cd82]">
              <Amount>{formatNumber(petiCount, 1)}</Amount> of {formatNumber(petiGoal)} peti
            </span>
            <Amount>{formatInr(Math.max(crores * CRORE - netWorth, 0))}</Amount> to go
          </p>
        </div>

        <div
          role="img"
          aria-label={`${formatNumber(petiCount, 1)} of ${petiGoal} peti filled`}
          className="mt-6 grid grid-cols-10 gap-1 sm:mt-8 sm:grid-cols-20 sm:gap-1.5"
        >
          {Array.from({length: BOXES}, (_, index) => {
            const background = boxBackground(index, segments);
            return (
              <div
                key={index}
                className="peti"
                data-filled={background ? "" : undefined}
                style={
                  background
                    ? ({
                        backgroundImage: background,
                        "--i": Math.min(index, 40),
                      } as React.CSSProperties)
                    : undefined
                }
              />
            );
          })}
        </div>
        <p className="mt-3 text-sm text-white/60">
          One box is {formatInr(boxValue)}
          {boxValue === 1e5 ? ", or 1 peti" : ""}.
        </p>
      </div>

      <ul className="grid border-t border-white/12 bg-black/15 lg:grid-cols-5">
        {holdings.map(({key, label, href, value, note}) => (
          <li
            key={key}
            className="border-white/12 not-first:border-t lg:not-first:border-t-0 lg:not-first:border-l"
          >
            <Link
              href={href}
              className="grid h-full grid-cols-[1fr_auto] items-baseline gap-x-4 px-5 py-3.5 transition-colors hover:bg-white/6 focus-visible:bg-white/10 focus-visible:outline-none lg:block lg:py-4"
            >
              <span className="flex items-center gap-2 text-white/80">
                <span
                  aria-hidden
                  className="size-2.5 rounded-[2px]"
                  style={{background: `var(--chart-${key})`}}
                />
                {label}
              </span>
              <Amount className="block text-xl font-semibold text-white">{formatInr(value)}</Amount>
              <span className="col-span-2 block text-sm text-white/65">{note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
