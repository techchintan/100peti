"use client";

import {useMemo, useState} from "react";
import {ChevronRight, Paperclip, Plus} from "lucide-react";

import {SegmentedControl} from "@/components/finance/chart-shell";
import {Amount, EmptyState, PageHeader} from "@/components/finance/page-shell";
import {Button} from "@/components/ui/button";
import {Dialog, DialogContent} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  categoryLabel,
  formatGrams,
  formatTola,
  goldItemValue,
  purityLabel,
  summariseGold,
  type GoldItem,
  type GoldSettings,
  type GoldType,
} from "@/lib/finance/gold";
import {formatDate, formatInr, formatInrSigned} from "@/lib/format";
import {cn} from "@/lib/utils";

import {GoldDetail} from "./gold-detail";
import {GoldForm} from "./gold-form";
import {GoldSummary} from "./gold-summary";

type Panel = {mode: "new"} | {mode: "view" | "edit"; id: string};
type SortKey = "recent" | "weight" | "value";

export function GoldWorkspace({
  items,
  settings,
  today,
}: {
  items: GoldItem[];
  settings: GoldSettings;
  today: string;
}) {
  const [type, setType] = useState<GoldType | "all">("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [panel, setPanel] = useState<Panel | null>(null);

  const totals = useMemo(() => summariseGold(items, settings), [items, settings]);

  const visible = useMemo(() => {
    const worth = (item: GoldItem) =>
      goldItemValue(item, settings.ratePer10g) ?? item.purchasePrice;
    const compare: Record<SortKey, (a: GoldItem, b: GoldItem) => number> = {
      recent: (a, b) => (b.purchaseDate ?? "").localeCompare(a.purchaseDate ?? ""),
      weight: (a, b) => b.weightGrams - a.weightGrams,
      value: (a, b) => worth(b) - worth(a),
    };
    return items.filter((item) => type === "all" || item.goldType === type).sort(compare[sort]);
  }, [items, settings.ratePer10g, sort, type]);

  const selected =
    panel && panel.mode !== "new" ? items.find((i) => i._id === panel.id) : undefined;
  const isForm = panel?.mode === "new" || panel?.mode === "edit";
  const isOpen = panel?.mode === "new" || Boolean(selected);

  return (
    <>
      <PageHeader title="Gold" description="Ornaments and bullion, in grams and tola.">
        <Button className="h-10 text-base" onClick={() => setPanel({mode: "new"})}>
          <Plus />
          Add gold
        </Button>
      </PageHeader>

      <GoldSummary totals={totals} settings={settings} today={today} />

      {items.length === 0 ? (
        <EmptyState
          title="Nothing in the tijori yet"
          description="Add each ornament, coin or bar with its weight, price, purchase date and invoices."
        >
          <Button className="h-10 text-base" onClick={() => setPanel({mode: "new"})}>
            <Plus />
            Add your first item
          </Button>
        </EmptyState>
      ) : (
        <section className="panel">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:px-5">
            <SegmentedControl
              label="Show"
              value={type}
              onChange={setType}
              options={[
                {value: "all", label: "All"},
                {value: "ornament", label: "Ornaments"},
                {value: "bullion", label: "Bullion"},
              ]}
            />
            <Select value={sort} onValueChange={(next) => setSort(next as SortKey)}>
              <SelectTrigger aria-label="Sort by" className="min-w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Newest first</SelectItem>
                <SelectItem value="weight">Heaviest first</SelectItem>
                <SelectItem value="value">Highest value first</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {visible.length === 0 ? (
            <p className="text-muted-foreground px-5 py-12 text-center">
              No {type === "bullion" ? "bullion" : "ornaments"} added yet.
            </p>
          ) : (
            <ul className="divide-y">
              {visible.map((item) => (
                <GoldRow
                  key={item._id}
                  item={item}
                  settings={settings}
                  onOpen={() => setPanel({mode: "view", id: item._id})}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      <Dialog open={isOpen} onOpenChange={(open) => !open && setPanel(null)}>
        <DialogContent
          side="side"
          // A stray click outside shouldn't throw away a half-filled form.
          onInteractOutside={(event) => isForm && event.preventDefault()}
        >
          {isForm ? (
            <GoldForm
              key={selected?._id ?? "new"}
              item={selected}
              settings={settings}
              today={today}
              onDone={(id) => setPanel({mode: "view", id})}
              onCancel={() => setPanel(selected ? {mode: "view", id: selected._id} : null)}
            />
          ) : selected ? (
            <GoldDetail
              item={selected}
              settings={settings}
              onEdit={() => setPanel({mode: "edit", id: selected._id})}
              onDeleted={() => setPanel(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function GoldRow({
  item,
  settings,
  onOpen,
}: {
  item: GoldItem;
  settings: GoldSettings;
  onOpen: () => void;
}) {
  const value = goldItemValue(item, settings.ratePer10g);
  const gain = value == null ? null : value - item.purchasePrice;

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="hover:bg-secondary/60 focus-visible:bg-secondary grid w-full cursor-pointer grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 px-4 py-4 text-left transition-colors outline-none sm:px-5 md:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_auto] md:items-center"
      >
        <span className="min-w-0">
          <span className="block truncate text-lg leading-snug font-semibold">{item.itemName}</span>
          <span className="text-muted-foreground block text-sm">
            {categoryLabel(item.goldType, item.category)}, {purityLabel(item.purity)}
          </span>
          {item.invoices.length > 0 ? (
            <span className="text-muted-foreground mt-0.5 flex items-center gap-1 text-sm">
              <Paperclip className="size-3.5" aria-hidden />
              {item.invoices.length} {item.invoices.length === 1 ? "invoice" : "invoices"}
            </span>
          ) : null}
        </span>

        <span className="text-right md:text-left">
          <span className="block font-semibold whitespace-nowrap tabular-nums">
            {formatGrams(item.weightGrams)}
          </span>
          <span className="text-brass block text-sm whitespace-nowrap tabular-nums">
            {formatTola(item.weightGrams, settings.tolaStandard)}
          </span>
        </span>

        <span>
          <span className="text-muted-foreground block text-sm">Paid</span>
          <Amount className="block">{formatInr(item.purchasePrice)}</Amount>
          <span className="text-muted-foreground block text-sm">
            {formatDate(item.purchaseDate)}
          </span>
        </span>

        <span className="text-right md:text-left">
          <span className="text-muted-foreground block text-sm">Worth today</span>
          {value == null || gain == null ? (
            <span className="text-muted-foreground block">Set the rate</span>
          ) : (
            <>
              <Amount className="block font-semibold">{formatInr(value)}</Amount>
              <Amount className={cn("block text-sm", gain < 0 ? "text-out" : "text-in")}>
                {formatInrSigned(gain)}
              </Amount>
            </>
          )}
        </span>

        <ChevronRight className="text-muted-foreground hidden size-5 md:block" aria-hidden />
      </button>
    </li>
  );
}
