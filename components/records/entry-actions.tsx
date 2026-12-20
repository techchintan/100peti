"use client";

import {useState} from "react";
import {Pencil, Plus, Trash2, Undo2} from "lucide-react";

import {Amount} from "@/components/finance/page-shell";
import {Button} from "@/components/ui/button";
import {entryKind} from "@/lib/finance/portfolio";
import {formatInr} from "@/lib/format";

import type {Confirmation} from "./confirm-dialog";
import {EntryForm, type EditableEntry, type EntryContext} from "./entry-form";
import {RecordDialog} from "./record-form";
import {RowMenu} from "./row-menu";

export function AddEntryButton({
  context,
  label = "Add entry",
}: {
  context: EntryContext;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="h-10 text-base" onClick={() => setOpen(true)}>
        <Plus />
        {label}
      </Button>
      <RecordDialog open={open} onClose={() => setOpen(false)}>
        <EntryForm context={context} onClose={() => setOpen(false)} />
      </RecordDialog>
    </>
  );
}

const rupees = (amount: number) => <Amount>{formatInr(amount)}</Amount>;

/** Says what deleting does to your cash before you agree to it. */
export function confirmDeleteEntry(entry: EditableEntry, cash: number): Confirmation {
  const kind = entryKind(entry);
  const amount = entry.transactionAmount;
  const isSettled = kind === "returnedLoan" || kind === "return";
  const name = entry.transactionDescription?.trim();
  return {
    title: isSettled ? "Delete this loan and its return?" : "Delete this entry?",
    body: isSettled ? (
      <>
        Both the {rupees(amount)} you lent and the {rupees(amount)} that came back will go, so your
        cash at home stays {rupees(cash)}. It can&apos;t be undone.
      </>
    ) : (
      <>
        {name ? `“${name.length > 80 ? `${name.slice(0, 80)}…` : name}”` : "It"} goes for good. Your
        cash at home will change from {rupees(cash)} to{" "}
        {rupees(kind === "income" ? cash - amount : cash + amount)}.
      </>
    ),
    confirmLabel: isSettled ? "Delete both" : "Delete",
    keepLabel: "Keep it",
    destructive: true,
    url: `/api/entries/${entry._id}`,
    method: "DELETE",
    message: isSettled ? "Loan and return deleted" : "Entry deleted",
  };
}

export function confirmUndoReturn(entry: EditableEntry, cash: number): Confirmation {
  const amount = entry.transactionAmount;
  return {
    title: "Undo this return?",
    body: (
      <>
        {rupees(amount)} goes back to being lent out, and your cash at home changes from{" "}
        {rupees(cash)} to {rupees(cash - amount)}.
      </>
    ),
    confirmLabel: "Undo return",
    url: `/api/entries/${entry._id}/return`,
    method: "DELETE",
    message: "Loan is out again",
  };
}

export function EntryMenu({
  entry,
  cash,
  onEdit,
  onConfirm,
}: {
  entry: EditableEntry;
  cash: number;
  onEdit: () => void;
  onConfirm: (confirmation: Confirmation) => void;
}) {
  const kind = entryKind(entry);
  const isSettled = kind === "returnedLoan" || kind === "return";
  return (
    <RowMenu
      label={entry.transactionDescription?.trim() || "this entry"}
      actions={[
        {label: "Edit", icon: Pencil, onSelect: onEdit},
        ...(isSettled
          ? [
              {
                label: "Undo return",
                icon: Undo2,
                onSelect: () => onConfirm(confirmUndoReturn(entry, cash)),
              },
            ]
          : []),
        {
          label: "Delete",
          icon: Trash2,
          destructive: true,
          onSelect: () => onConfirm(confirmDeleteEntry(entry, cash)),
        },
      ]}
    />
  );
}
