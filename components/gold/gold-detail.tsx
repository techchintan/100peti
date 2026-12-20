"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";

import {Amount} from "@/components/finance/page-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {Button, buttonVariants} from "@/components/ui/button";
import {
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  categoryLabel,
  formatGrams,
  formatTola,
  goldItemValue,
  purityLabel,
  type GoldItem,
  type GoldSettings,
} from "@/lib/finance/gold";
import {formatDate, formatInr, formatInrSigned} from "@/lib/format";
import {requestJson} from "@/lib/request";
import {cn} from "@/lib/utils";

import {InvoiceLink} from "./invoice-link";

export function GoldDetail({
  item,
  settings,
  onEdit,
  onDeleted,
}: {
  item: GoldItem;
  settings: GoldSettings;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const value = goldItemValue(item, settings.ratePer10g);
  const gain = value == null ? null : value - item.purchasePrice;

  const facts: [string, React.ReactNode][] = [
    ["Purity", purityLabel(item.purity)],
    ["Bought on", formatDate(item.purchaseDate)],
    ["Bought from", item.seller],
    ["Price per gram", <Amount key="g">{formatInr(item.purchasePrice / item.weightGrams)}</Amount>],
    [
      "Making charges",
      item.makingCharges != null ? <Amount key="m">{formatInr(item.makingCharges)}</Amount> : null,
    ],
    ["Belongs to", item.owner],
    ["Kept at", item.location],
    ["HUID", item.huid],
  ];

  async function remove() {
    setDeleting(true);
    const result = await requestJson(`/api/gold/${item._id}`, "DELETE");
    setDeleting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`${item.itemName} deleted`);
    onDeleted();
    router.refresh();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{item.itemName}</DialogTitle>
        <DialogDescription>{categoryLabel(item.goldType, item.category)}</DialogDescription>
      </DialogHeader>

      <DialogBody className="space-y-7">
        <div>
          <p className="figure-wide text-4xl leading-tight font-semibold tabular-nums">
            {formatGrams(item.weightGrams)}
          </p>
          <p className="text-brass text-lg font-medium tabular-nums">
            {formatTola(item.weightGrams, settings.tolaStandard)}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-y py-4">
          <div>
            <dt className="text-muted-foreground text-sm">Paid</dt>
            <dd>
              <Amount className="text-xl font-semibold">{formatInr(item.purchasePrice)}</Amount>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-sm">
              {item.valueOverride != null ? "Worth today (your figure)" : "Worth today"}
            </dt>
            <dd>
              {value == null || gain == null ? (
                <span className="text-muted-foreground">Set the gold rate first</span>
              ) : (
                <>
                  <Amount className="block text-xl font-semibold">{formatInr(value)}</Amount>
                  <Amount className={cn("text-sm", gain < 0 ? "text-out" : "text-in")}>
                    {formatInrSigned(gain)}
                  </Amount>
                </>
              )}
            </dd>
          </div>
        </dl>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          {facts
            .filter(([, fact]) => fact)
            .map(([label, fact]) => (
              <div key={label}>
                <dt className="text-muted-foreground text-sm">{label}</dt>
                <dd className="break-words">{fact}</dd>
              </div>
            ))}
        </dl>

        {item.notes ? (
          <div>
            <h3 className="text-muted-foreground text-sm">Notes</h3>
            <p className="whitespace-pre-wrap">{item.notes}</p>
          </div>
        ) : null}

        <div>
          <h3 className="font-semibold">Invoices</h3>
          {item.invoices.length === 0 ? (
            <p className="text-muted-foreground">None added. Choose Edit to upload them.</p>
          ) : (
            <ul className="mt-2 divide-y rounded-lg border">
              {item.invoices.map((invoice) => (
                <li key={invoice.key}>
                  <InvoiceLink itemId={item._id} invoice={invoice} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogBody>

      <DialogFooter className="justify-between">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="text-destructive" disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {item.itemName}?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the entry
                {item.invoices.length > 0
                  ? ` and its ${item.invoices.length === 1 ? "invoice" : `${item.invoices.length} invoices`}`
                  : ""}{" "}
                for good. It can&apos;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                onClick={remove}
                className={buttonVariants({variant: "destructive"})}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button onClick={onEdit}>Edit</Button>
      </DialogFooter>
    </>
  );
}
