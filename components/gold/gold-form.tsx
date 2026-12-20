"use client";

import {useId, useRef, useState} from "react";
import {useRouter} from "next/navigation";
import {Upload, X} from "lucide-react";
import {toast} from "sonner";

import {SegmentedControl} from "@/components/finance/chart-shell";
import {Amount} from "@/components/finance/page-shell";
import {Button} from "@/components/ui/button";
import {
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatTola,
  GOLD_CATEGORIES,
  GOLD_PURITIES,
  GOLD_TYPES,
  goldItemValue,
  type GoldItem,
  type GoldPurity,
  type GoldSettings,
  type GoldType,
} from "@/lib/finance/gold";
import {parseGoldInput, type GoldInputErrors} from "@/lib/finance/gold-input";
import {INVOICE_ACCEPT, MAX_INVOICES_PER_ITEM} from "@/lib/finance/invoice-limits";
import {formatInr} from "@/lib/format";
import {prepareInvoice} from "@/lib/prepare-invoice";
import {requestJson} from "@/lib/request";
import {cn} from "@/lib/utils";

import {formatBytes, InvoiceLink} from "./invoice-link";

type QueuedFile = {key: string; file: File};

function hasExtraDetails(item?: GoldItem) {
  return Boolean(
    item?.seller ||
      item?.owner ||
      item?.location ||
      item?.huid ||
      item?.makingCharges != null ||
      item?.valueOverride != null,
  );
}

export function GoldForm({
  item,
  settings,
  today,
  onDone,
  onCancel,
}: {
  item?: GoldItem;
  settings: GoldSettings;
  today: string;
  onDone: (id: string) => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [goldType, setGoldType] = useState<GoldType>(item?.goldType ?? "ornament");
  const [category, setCategory] = useState(item?.category ?? "");
  const [purity, setPurity] = useState<GoldPurity>(item?.purity ?? "22k");
  const [weight, setWeight] = useState(item?.weightGrams?.toString() ?? "");
  const [errors, setErrors] = useState<GoldInputErrors>({});
  const [showMore, setShowMore] = useState(() => hasExtraDetails(item));

  const [invoices, setInvoices] = useState(item?.invoices ?? []);
  const [removed, setRemoved] = useState<string[]>([]);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  // Set once the entry exists, so retrying a failed upload doesn't save it twice.
  const [savedId, setSavedId] = useState(item?._id);

  const grams = Number(weight.replace(/,/g, ""));
  const hasWeight = Number.isFinite(grams) && grams > 0;
  const estimate = hasWeight
    ? goldItemValue({weightGrams: grams, purity, valueOverride: null}, settings.ratePer10g)
    : null;

  function showErrors(next: GoldInputErrors) {
    setErrors(next);
    if (next.huid || next.makingCharges || next.valueOverride) setShowMore(true);
  }

  const clearError = (field: keyof GoldInputErrors) =>
    setErrors((current) => (current[field] ? {...current, [field]: undefined} : current));

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const room = MAX_INVOICES_PER_ITEM - invoices.length - queue.length;
    const chosen = [...files];
    if (chosen.length > room) {
      toast.error(`An item can have up to ${MAX_INVOICES_PER_ITEM} invoices`);
    }

    const ready: QueuedFile[] = [];
    for (const original of chosen.slice(0, Math.max(room, 0))) {
      const result = await prepareInvoice(original);
      if (result.ok) ready.push({key: crypto.randomUUID(), file: result.file});
      else toast.error(result.error);
    }
    setQueue((current) => [...current, ...ready]);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = {
      ...Object.fromEntries(new FormData(event.currentTarget)),
      goldType,
      category,
      purity,
      weightGrams: weight,
    };

    const input = parseGoldInput(raw, today);
    if (!input.ok) {
      showErrors(input.errors);
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
      );
      return;
    }

    setErrors({});
    setStatus("Saving…");
    const saved = savedId
      ? await requestJson<{id: string}>(`/api/gold/${savedId}`, "PUT", input.data)
      : await requestJson<{id: string}>("/api/gold", "POST", input.data);

    if (!saved.ok) {
      setStatus(null);
      if (saved.fields) showErrors(saved.fields as GoldInputErrors);
      toast.error(saved.error);
      return;
    }

    const id = saved.data.id;
    setSavedId(id);
    const problems: string[] = [];

    for (const key of removed) {
      const result = await requestJson(`/api/gold/${id}/invoices/${key}`, "DELETE");
      if (result.ok) setRemoved((current) => current.filter((other) => other !== key));
      else problems.push(result.error);
    }

    for (const [index, {key, file}] of queue.entries()) {
      setStatus(
        queue.length > 1 ? `Uploading ${index + 1} of ${queue.length}…` : "Uploading invoice…",
      );
      const form = new FormData();
      form.set("file", file);
      const result = await requestJson(`/api/gold/${id}/invoices`, "POST", form);
      if (result.ok) setQueue((current) => current.filter((other) => other.key !== key));
      else problems.push(`${file.name}: ${result.error}`);
    }

    setStatus(null);
    router.refresh();

    if (problems.length > 0) {
      toast.error("The item is saved, but some invoices are not", {
        description: problems.join(" "),
        duration: 10_000,
      });
      return;
    }
    toast.success(item ? "Changes saved" : "Gold added");
    onDone(id);
  }

  return (
    <form ref={formRef} onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader>
        <DialogTitle>{item ? `Edit ${item.itemName}` : "Add gold"}</DialogTitle>
        <DialogDescription className={item ? "sr-only" : undefined}>
          One entry for each piece or purchase.
        </DialogDescription>
      </DialogHeader>

      <DialogBody>
        <fieldset disabled={status !== null} className="space-y-5">
          <SegmentedControl
            label="Type"
            value={goldType}
            onChange={(next) => {
              setGoldType(next);
              setCategory("");
              setPurity(next === "bullion" ? "24k" : "22k");
            }}
            options={GOLD_TYPES.map(({value, label}) => ({value, label}))}
            className="[&>button]:flex-1"
          />

          <Field label="Name" error={errors.itemName}>
            {(props) => (
              <Input
                {...props}
                name="itemName"
                defaultValue={item?.itemName}
                placeholder={goldType === "bullion" ? "10 g coin" : "Wedding necklace"}
                autoComplete="off"
                onChange={() => clearError("itemName")}
              />
            )}
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="What it is" error={errors.category}>
              {(props) => (
                <Select
                  value={category}
                  onValueChange={(next) => {
                    setCategory(next);
                    clearError("category");
                  }}
                >
                  <SelectTrigger {...props} className="h-10! w-full text-base">
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {GOLD_CATEGORIES[goldType].map(({value, label}) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Purity" error={errors.purity}>
              {(props) => (
                <Select value={purity} onValueChange={(next) => setPurity(next as GoldPurity)}>
                  <SelectTrigger {...props} className="h-10! w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOLD_PURITIES.map(({value, label, hallmark}) => (
                      <SelectItem key={value} value={value}>
                        {label} ({hallmark})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          </div>

          <Field
            label="Weight in grams"
            error={errors.weightGrams}
            hint={
              <span className="flex flex-wrap justify-between gap-x-4">
                <span className="text-brass text-base font-medium tabular-nums">
                  {hasWeight
                    ? `= ${formatTola(grams, settings.tolaStandard)}`
                    : "Shows in tola as you type"}
                </span>
                {estimate != null ? (
                  <span className="text-muted-foreground">
                    Worth about <Amount>{formatInr(estimate)}</Amount> today
                  </span>
                ) : null}
              </span>
            }
          >
            {(props) => (
              <Input
                {...props}
                name="weightGrams"
                inputMode="decimal"
                autoComplete="off"
                value={weight}
                onChange={(event) => {
                  setWeight(event.target.value);
                  clearError("weightGrams");
                }}
              />
            )}
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Price paid (₹)" error={errors.purchasePrice} hint="With making and GST">
              {(props) => (
                <Input
                  {...props}
                  name="purchasePrice"
                  inputMode="decimal"
                  autoComplete="off"
                  defaultValue={item?.purchasePrice}
                  onChange={() => clearError("purchasePrice")}
                />
              )}
            </Field>
            <Field label="Purchase date" error={errors.purchaseDate}>
              {(props) => (
                <Input
                  {...props}
                  name="purchaseDate"
                  type="date"
                  max={today}
                  defaultValue={item?.purchaseDate ?? today}
                  onChange={() => clearError("purchaseDate")}
                />
              )}
            </Field>
          </div>

          <div>
            <p className="text-sm font-medium">Invoices</p>
            {invoices.length + queue.length > 0 ? (
              <ul className="mt-1.5 divide-y rounded-lg border">
                {invoices.map((invoice) => (
                  <li key={invoice.key} className="flex items-center pr-1.5">
                    <InvoiceLink itemId={item!._id} invoice={invoice} />
                    <RemoveButton
                      name={invoice.name}
                      onClick={() => {
                        setInvoices((all) => all.filter(({key}) => key !== invoice.key));
                        setRemoved((all) => [...all, invoice.key]);
                      }}
                    />
                  </li>
                ))}
                {queue.map(({key, file}) => (
                  <li key={key} className="flex items-center gap-3 py-2.5 pr-1.5 pl-3">
                    <Upload className="text-brass size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{file.name}</span>
                      <span className="text-muted-foreground block text-sm">
                        {formatBytes(file.size)}, uploads when you save
                      </span>
                    </span>
                    <RemoveButton
                      name={file.name}
                      onClick={() => setQueue((all) => all.filter((other) => other.key !== key))}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
            <InvoiceDropZone onFiles={addFiles} />
          </div>

          <Field label="Notes" error={errors.notes}>
            {(props) => (
              <textarea
                {...props}
                name="notes"
                rows={3}
                maxLength={2000}
                defaultValue={item?.notes ?? ""}
                className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 w-full rounded-md border bg-transparent px-3 py-2 outline-none focus-visible:ring-[3px]"
              />
            )}
          </Field>

          <details
            className="group rounded-lg border"
            open={showMore}
            onToggle={(event) => setShowMore(event.currentTarget.open)}
          >
            <summary className="cursor-pointer px-4 py-3 font-medium">More details</summary>
            <div className="grid grid-cols-2 gap-4 px-4 pt-1 pb-4">
              <Field label="Bought from">
                {(props) => <Input {...props} name="seller" defaultValue={item?.seller ?? ""} />}
              </Field>
              <Field label="Making charges (₹)" error={errors.makingCharges}>
                {(props) => (
                  <Input
                    {...props}
                    name="makingCharges"
                    inputMode="decimal"
                    defaultValue={item?.makingCharges ?? ""}
                    onChange={() => clearError("makingCharges")}
                  />
                )}
              </Field>
              <Field label="Belongs to">
                {(props) => <Input {...props} name="owner" defaultValue={item?.owner ?? ""} />}
              </Field>
              <Field label="Kept at">
                {(props) => (
                  <Input
                    {...props}
                    name="location"
                    placeholder="Bank locker"
                    defaultValue={item?.location ?? ""}
                  />
                )}
              </Field>
              <Field label="HUID" error={errors.huid} hint="6-character hallmark ID">
                {(props) => (
                  <Input
                    {...props}
                    name="huid"
                    maxLength={6}
                    autoComplete="off"
                    className="uppercase"
                    defaultValue={item?.huid ?? ""}
                    onChange={() => clearError("huid")}
                  />
                )}
              </Field>
              <Field
                label="Value today (₹)"
                error={errors.valueOverride}
                hint="Empty uses the gold rate"
              >
                {(props) => (
                  <Input
                    {...props}
                    name="valueOverride"
                    inputMode="decimal"
                    defaultValue={item?.valueOverride ?? ""}
                    onChange={() => clearError("valueOverride")}
                  />
                )}
              </Field>
            </div>
          </details>
        </fieldset>
      </DialogBody>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={status !== null}>
          Cancel
        </Button>
        <Button type="submit" disabled={status !== null} aria-live="polite">
          {status ?? (item ? "Save changes" : "Add gold")}
        </Button>
      </DialogFooter>
    </form>
  );
}

type ControlProps = {id: string; "aria-invalid": boolean; "aria-describedby"?: string};

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  children: (props: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;

  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} className="text-destructive text-sm font-medium">
          {error}
        </p>
      ) : hint ? (
        <div id={noteId} className="text-muted-foreground text-sm">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

function RemoveButton({name, onClick}: {name: string; onClick: () => void}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Remove ${name}`}
      className="text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-ring grid size-10 shrink-0 cursor-pointer place-items-center rounded-md outline-none focus-visible:ring-2"
    >
      <X className="size-4" />
    </button>
  );
}

function InvoiceDropZone({onFiles}: {onFiles: (files: FileList | null) => void}) {
  const [over, setOver] = useState(false);

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFiles(event.dataTransfer.files);
      }}
      className={cn(
        "border-input hover:bg-secondary/60 focus-within:ring-ring/50 mt-1.5 flex cursor-pointer flex-col items-center rounded-lg border border-dashed px-4 py-5 text-center focus-within:ring-[3px]",
        over && "bg-secondary border-ring",
      )}
    >
      <input
        type="file"
        multiple
        accept={INVOICE_ACCEPT}
        className="sr-only"
        onChange={(event) => {
          onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <span className="font-medium">Add invoices</span>
      <span className="text-muted-foreground text-sm">
        Drop files here or tap to choose. PDF, JPG, PNG or WebP
      </span>
    </label>
  );
}
