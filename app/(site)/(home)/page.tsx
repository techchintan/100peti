import Link from "next/link";

import {CashFlowCharts} from "@/components/finance/cash-flow-charts";
import {Amount} from "@/components/finance/page-shell";
import {ExposedRecords} from "@/components/exposed-records";
import {NetWorthHistory} from "@/components/finance/net-worth-history";
import {AddEntryButton} from "@/components/records/entry-actions";
import {WriteNoteButton} from "@/components/records/list-actions";
import {PetiHero, type Holding} from "@/components/finance/peti-hero";
import {getHomePageData} from "@/lib/finance/data";
import {formatGrams, formatTola} from "@/lib/finance/gold";
import {formatMonth, nextMonth} from "@/lib/finance/net-worth-history";
import {entryKind, entryParties, isMoneyIn} from "@/lib/finance/portfolio";
import {formatDate, formatInr, formatInrSigned, formatPercent} from "@/lib/format";
import {cn} from "@/lib/utils";

export const dynamic = "force-dynamic";

const NOTES_ON_HOME = 4;

export default async function HomePage() {
  const {
    wealth,
    totals,
    goldTotals,
    goldSettings,
    cashFlow,
    recent,
    entryContext,
    lentByPerson,
    openNotes,
    exposedRecords,
    history,
    netWorth,
    tradingGain,
  } = await getHomePageData();

  const holdings: Holding[] = [
    {
      key: "cash",
      label: "Cash at home",
      href: "/cash/rokda",
      value: wealth.cash,
      note: "In hand right now",
    },
    {
      key: "notes",
      label: "New notes",
      href: "/cash/new-notes",
      value: wealth.notesValue,
      note: `${wealth.notesCount} denominations`,
    },
    {
      key: "trading",
      label: "Trading",
      href: "/trading-investment",
      value: wealth.tradingValue,
      note: wealth.tradingInvested ? (
        <>
          <Amount>{formatInrSigned(tradingGain)}</Amount> (
          {formatPercent((tradingGain / wealth.tradingInvested) * 100)})
        </>
      ) : (
        "Nothing invested yet"
      ),
    },
    {
      key: "gold",
      label: "Gold",
      href: "/gold-wealth",
      value: wealth.goldValue,
      note: goldTotals.count ? (
        <>
          {formatGrams(goldTotals.weight)},{" "}
          {formatTola(goldTotals.weight, goldSettings.tolaStandard)}
          {goldTotals.atCost ? ", at price paid" : ""}
        </>
      ) : (
        "Add your first item"
      ),
    },
    {
      key: "lent",
      label: "Lent out",
      href: "/cash/rokda",
      value: totals.lentMoney,
      note:
        lentByPerson.length === 0
          ? "Nobody owes you"
          : `With ${lentByPerson.length} ${lentByPerson.length === 1 ? "person" : "people"}`,
    },
  ];

  const mostLent = Math.max(...lentByPerson.map((person) => person.amount), 1);

  return (
    <div className="grid grid-cols-1 gap-6">
      {exposedRecords > 0 ? <ExposedRecords count={exposedRecords} /> : null}
      <PetiHero netWorth={netWorth} holdings={holdings} />

      <div className="flex flex-wrap gap-2 max-lg:-order-1">
        <AddEntryButton context={entryContext} />
        <WriteNoteButton variant="outline" />
      </div>

      {history.length > 1 ? (
        <NetWorthHistory months={history} />
      ) : (
        <p className="text-muted-foreground px-1 text-sm">
          Your net worth is saved every month. The chart starts in{" "}
          {formatMonth(nextMonth(history[0].month), "long")}.
        </p>
      )}

      <CashFlowCharts transactions={cashFlow} totals={totals} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="panel">
          <div className="flex items-baseline justify-between gap-4 border-b px-5 py-4">
            <h2 className="text-xl font-semibold">Latest entries</h2>
            <Link href="/cash/rokda" className="text-primary font-medium hover:underline">
              Open Rokda
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-muted-foreground px-5 py-8">No entries yet.</p>
          ) : (
            <ul className="divide-y">
              {recent.map((entry) => {
                const kind = entryKind(entry);
                const parties = entryParties(entry);
                return (
                  <li
                    key={entry._id}
                    className="flex items-baseline justify-between gap-4 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {entry.transactionDescription?.trim() || parties || "No note"}
                      </p>
                      <p className="text-muted-foreground truncate text-sm">
                        {[formatDate(entry.transactionDate), parties].filter(Boolean).join(", ")}
                      </p>
                    </div>
                    <Amount
                      className={cn(
                        "font-semibold",
                        kind === "income"
                          ? "text-in"
                          : kind === "expense"
                            ? "text-out"
                            : "text-lent",
                      )}
                    >
                      {formatInrSigned(
                        isMoneyIn(kind) ? entry.transactionAmount : -entry.transactionAmount,
                      )}
                    </Amount>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="panel">
            <div className="flex items-baseline justify-between gap-4 border-b px-5 py-4">
              <h2 className="text-xl font-semibold">Lent out</h2>
              <Amount className="text-lent font-semibold">{formatInr(totals.lentMoney)}</Amount>
            </div>
            {lentByPerson.length === 0 ? (
              <p className="text-muted-foreground px-5 py-8">Nobody owes you money right now.</p>
            ) : (
              <ul className="space-y-4 px-5 py-5">
                {lentByPerson.map(({name, amount}) => (
                  <li key={name}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="truncate font-medium">{name}</span>
                      <Amount>{formatInr(amount)}</Amount>
                    </div>
                    <div className="bg-secondary mt-1.5 h-1.5 overflow-hidden rounded-full">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(amount / mostLent) * 100}%`,
                          background: "var(--chart-lent)",
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <div className="flex items-baseline justify-between gap-4 border-b px-5 py-4">
              <h2 className="text-xl font-semibold">To remember</h2>
              <Link href="/notebook" className="text-primary font-medium hover:underline">
                Open notebook
              </Link>
            </div>
            {openNotes.length === 0 ? (
              <p className="text-muted-foreground px-5 py-8">Nothing pending in your notebook.</p>
            ) : (
              <ul className="divide-y">
                {openNotes.slice(0, NOTES_ON_HOME).map((note) => (
                  <li key={note.id} className="flex items-baseline justify-between gap-4 px-5 py-3">
                    <span className="min-w-0 truncate font-medium">{note.title}</span>
                    {note.amount ? <Amount>{formatInr(note.amount)}</Amount> : null}
                  </li>
                ))}
                {openNotes.length > NOTES_ON_HOME ? (
                  <li className="text-muted-foreground px-5 py-3 text-sm">
                    {openNotes.length - NOTES_ON_HOME} more in the notebook
                  </li>
                ) : null}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
