"use client";

import {useDeferredValue, useMemo, useState} from "react";
import {Download, Search} from "lucide-react";

import {SegmentedControl} from "@/components/finance/chart-shell";
import {Amount} from "@/components/finance/page-shell";
import {ConfirmDialog, type Confirmation} from "@/components/records/confirm-dialog";
import {EntryMenu} from "@/components/records/entry-actions";
import {EntryForm, type EntryContext} from "@/components/records/entry-form";
import {RecordDialog} from "@/components/records/record-form";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {aggregateCashFlowTotals, buildMonthCashFlow} from "@/lib/finance/chart-data";
import {downloadCsv} from "@/lib/csv";
import {
  formatFinancialYearLabel,
  getFinancialYearKey,
  listFinancialYearKeys,
} from "@/lib/finance/financial-year";
import {entryKind, entryParties, isMoneyIn, type EntryKind} from "@/lib/finance/portfolio";
import {formatDate, formatInr, formatInrSigned} from "@/lib/format";
import {cn} from "@/lib/utils";
import type {ROKDA_TRANSACTIONS_RESULT} from "@/sanity.types";

import {RecordReturnButton} from "./record-return-button";

type Entry = ROKDA_TRANSACTIONS_RESULT[number];

const PAGE_SIZE = 50;

/** "Lent" covers the whole story of a loan: out, still out, and back. */
const filters = {
  all: null,
  income: ["income"],
  expense: ["expense"],
  lent: ["lent", "returnedLoan", "return"],
} satisfies Record<string, EntryKind[] | null>;

type Filter = keyof typeof filters;

const kindStyles: Record<EntryKind, {label: string; text: string}> = {
  income: {label: "Income", text: "text-in"},
  expense: {label: "Expense", text: "text-out"},
  lent: {label: "Lent", text: "text-lent"},
  returnedLoan: {label: "Lent, returned", text: "text-lent"},
  return: {label: "Returned", text: "text-lent"},
};

function matchesSearch(entry: Entry, words: string[]) {
  if (words.length === 0) return true;
  const haystack = [
    entry.transactionDescription,
    entry.sender?.name,
    entry.receiver?.name,
    entry.borrower?.name,
    entry.transactionAmount,
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export function Ledger({
  context,
  initialSearch = "",
}: {
  context: Omit<EntryContext, "entries"> & {entries: Entry[]};
  initialSearch?: string;
}) {
  const {entries, cash} = context;
  const [kind, setKind] = useState<Filter>("all");
  const [year, setYear] = useState("all");
  const [search, setSearch] = useState(initialSearch);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const deferredSearch = useDeferredValue(search);

  const years = useMemo(
    () => listFinancialYearKeys(entries.map((entry) => entry.transactionDate)).reverse(),
    [entries],
  );

  const filtered = useMemo(() => {
    const words = deferredSearch.toLowerCase().replace(/[,₹]/g, "").split(/\s+/).filter(Boolean);
    const kinds: EntryKind[] | null = filters[kind];
    return entries.filter(
      (entry) =>
        (!kinds || kinds.includes(entryKind(entry))) &&
        (year === "all" || getFinancialYearKey(entry.transactionDate) === year) &&
        matchesSearch(entry, words),
    );
  }, [deferredSearch, entries, kind, year]);

  // Month totals cover every match, so they don't change as more rows are shown.
  const monthTotals = useMemo(
    () => new Map(buildMonthCashFlow(filtered).map((month) => [month.sortKey, month])),
    [filtered],
  );
  const totals = useMemo(() => aggregateCashFlowTotals([...monthTotals.values()]), [monthTotals]);

  const months = useMemo(() => {
    const groups = new Map<string, Entry[]>();
    for (const entry of filtered.slice(0, limit)) {
      const key = entry.transactionDate.slice(0, 7);
      groups.set(key, [...(groups.get(key) ?? []), entry]);
    }
    return [...groups];
  }, [filtered, limit]);

  const isFiltered = kind !== "all" || year !== "all" || search.trim() !== "";

  function filterBy(change: () => void) {
    change();
    setLimit(PAGE_SIZE);
  }

  function exportCsv() {
    downloadCsv(`rokda-${year === "all" ? "all-years" : year}.csv`, [
      ["Date", "Type", "Amount", "From", "To", "Lent to", "Note"],
      ...filtered.map((entry) => [
        entry.transactionDate,
        kindStyles[entryKind(entry)].label,
        entry.transactionAmount,
        entry.sender?.name ?? "",
        entry.receiver?.name ?? "",
        entry.borrower?.name ?? "",
        entry.transactionDescription ?? "",
      ]),
    ]);
  }

  return (
    <section className="panel">
      <div className="flex flex-col gap-3 border-b p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-60">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              type="search"
              aria-label="Search entries"
              placeholder="Search note, person or amount"
              value={search}
              onChange={(event) => filterBy(() => setSearch(event.target.value))}
              className="h-10 pl-9"
            />
          </div>
          <Select value={year} onValueChange={(next) => filterBy(() => setYear(next))}>
            <SelectTrigger className="h-10! min-w-32" aria-label="Financial year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All years</SelectItem>
              {years.map((key) => (
                <SelectItem key={key} value={key}>
                  {formatFinancialYearLabel(key)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="h-10"
            onClick={exportCsv}
            disabled={filtered.length === 0}
          >
            <Download />
            Export CSV
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <SegmentedControl
            label="Entry type"
            value={kind}
            onChange={(next) => filterBy(() => setKind(next))}
            options={[
              {value: "all", label: "All"},
              {value: "income", label: "Income"},
              {value: "expense", label: "Expense"},
              {value: "lent", label: "Lent"},
            ]}
          />
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
            {isFiltered ? (
              <>
                , net <Amount>{formatInrSigned(totals.netCash)}</Amount>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="font-medium">
            {entries.length === 0 ? "No entries yet" : "No entries match these filters"}
          </p>
          {isFiltered ? (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() =>
                filterBy(() => {
                  setKind("all");
                  setYear("all");
                  setSearch("");
                })
              }
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        months.map(([key, rows]) => {
          const month = monthTotals.get(key);
          return (
            <div key={key} className="border-b last:border-b-0">
              <div className="bg-secondary/60 flex items-baseline justify-between gap-4 px-4 py-2 sm:px-5">
                <h2 className="font-semibold">{month?.label}</h2>
                <Amount className="text-muted-foreground text-sm">
                  {formatInrSigned(month?.netCash ?? 0)}
                </Amount>
              </div>
              <ul className="divide-y">
                {rows.map((entry) => (
                  <LedgerRow
                    key={entry._id}
                    entry={entry}
                    cash={cash}
                    onEdit={() => setEditing(entry)}
                    onConfirm={setConfirmation}
                  />
                ))}
              </ul>
            </div>
          );
        })
      )}

      {filtered.length > limit ? (
        <div className="border-t p-4 text-center">
          <Button variant="outline" onClick={() => setLimit((current) => current + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, filtered.length - limit)} more
          </Button>
        </div>
      ) : null}

      <RecordDialog open={editing !== null} onClose={() => setEditing(null)}>
        {editing ? (
          <EntryForm
            key={editing._id}
            entry={editing}
            context={context}
            onClose={() => setEditing(null)}
          />
        ) : null}
      </RecordDialog>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </section>
  );
}

function LedgerRow({
  entry,
  cash,
  onEdit,
  onConfirm,
}: {
  entry: Entry;
  cash: number;
  onEdit: () => void;
  onConfirm: (confirmation: Confirmation) => void;
}) {
  const kind = entryKind(entry);
  const note = entry.transactionDescription?.trim();
  const parties = entryParties(entry);

  return (
    <li className="grid grid-cols-[1fr_auto_auto] items-start gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[6.5rem_1fr_auto_auto] sm:gap-x-4 sm:px-5">
      <p className="text-muted-foreground col-span-3 text-sm sm:col-span-1 sm:pt-0.5">
        {formatDate(entry.transactionDate)}
      </p>
      <div className="min-w-0">
        <p className="font-medium break-words">{note || parties || "No note"}</p>
        {note && parties ? <p className="text-muted-foreground text-sm">{parties}</p> : null}
        {kind === "lent" ? (
          <div className="mt-2">
            <RecordReturnButton
              id={entry._id}
              amount={formatInr(entry.transactionAmount)}
              borrower={entry.borrower?.name || "this person"}
            />
          </div>
        ) : null}
      </div>
      <div className="text-right">
        <Amount className={cn("font-semibold", kindStyles[kind].text)}>
          {formatInrSigned(isMoneyIn(kind) ? entry.transactionAmount : -entry.transactionAmount)}
        </Amount>
        <p className="text-muted-foreground text-sm">{kindStyles[kind].label}</p>
      </div>
      <EntryMenu entry={entry} cash={cash} onEdit={onEdit} onConfirm={onConfirm} />
    </li>
  );
}
