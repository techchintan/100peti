"use client";

import {useState} from "react";
import {BookOpenText, Pencil, Plus, Trash2} from "lucide-react";
import {useRouter} from "next/navigation";

import {Amount} from "@/components/finance/page-shell";
import {Button} from "@/components/ui/button";
import type {CashNote, Person, TradingInvestment} from "@/lib/finance/types";
import {formatInr} from "@/lib/format";
import {cn} from "@/lib/utils";

import {CashNoteForm} from "./cash-note-form";
import {ConfirmDialog, type Confirmation} from "./confirm-dialog";
import {HoldingForm} from "./holding-form";
import {NoteForm} from "./note-form";
import {PersonForm} from "./person-form";
import {RecordDialog} from "./record-form";
import {RowMenu, type RowAction} from "./row-menu";

function AddButton({
  label,
  variant,
  children,
}: {
  label: string;
  variant?: "outline";
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button
        variant={variant}
        className={cn("h-10 text-base", variant && "bg-card dark:bg-card")}
        onClick={() => setOpen(true)}
      >
        <Plus />
        {label}
      </Button>
      <RecordDialog open={open} onClose={close}>
        {children(close)}
      </RecordDialog>
    </>
  );
}

/** Edit and Delete for one row, with whatever else that row offers in between. */
function RecordMenu({
  label,
  editLabel = "Edit",
  confirmation,
  extra = [],
  children,
}: {
  label: string;
  editLabel?: string;
  confirmation: Confirmation;
  extra?: RowAction[];
  children: (close: () => void) => React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const close = () => setEditing(false);
  return (
    <>
      <RowMenu
        label={label}
        actions={[
          {label: editLabel, icon: Pencil, onSelect: () => setEditing(true)},
          ...extra,
          {
            label: "Delete",
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(true),
          },
        ]}
      />
      <RecordDialog open={editing} onClose={close}>
        {children(close)}
      </RecordDialog>
      <ConfirmDialog
        confirmation={deleting ? confirmation : null}
        onClose={() => setDeleting(false)}
      />
    </>
  );
}

const deletion = (
  type: string,
  id: string,
  words: Pick<Confirmation, "title" | "body" | "message">,
): Confirmation => ({
  ...words,
  confirmLabel: "Delete",
  keepLabel: "Keep it",
  destructive: true,
  url: `/api/records/${type}/${id}`,
  method: "DELETE",
});

export function AddCashNoteButton({listed, today}: {listed: number[]; today: string}) {
  return (
    <AddButton label="Add notes">
      {(close) => <CashNoteForm listed={listed} today={today} onClose={close} />}
    </AddButton>
  );
}

export function CashNoteMenu({
  note,
  listed,
  today,
}: {
  note: CashNote;
  listed: number[];
  today: string;
}) {
  return (
    <RecordMenu
      label={`₹${note.denomination} notes`}
      editLabel="Update count"
      confirmation={deletion("new-notes", note._id, {
        title: `Delete ₹${note.denomination} notes?`,
        body: (
          <>
            Your new notes and net worth go down by <Amount>{formatInr(note.totalValue)}</Amount>.
            It can&apos;t be undone.
          </>
        ),
        message: `₹${note.denomination} notes deleted`,
      })}
    >
      {(close) => <CashNoteForm note={note} listed={listed} today={today} onClose={close} />}
    </RecordMenu>
  );
}

export function AddHoldingButton({today}: {today: string}) {
  return (
    <AddButton label="Add holding">
      {(close) => <HoldingForm today={today} onClose={close} />}
    </AddButton>
  );
}

export function HoldingMenu({holding, today}: {holding: TradingInvestment; today: string}) {
  return (
    <RecordMenu
      label={holding.name}
      confirmation={deletion("holdings", holding._id, {
        title: `Delete ${holding.name}?`,
        body:
          holding.status === "sold" ? (
            "It's already out of your net worth, so no total changes. It can't be undone."
          ) : (
            <>
              Your trading total and net worth go down by{" "}
              <Amount>{formatInr(holding.currentValue)}</Amount>. If you sold it, mark it sold
              instead. It can&apos;t be undone.
            </>
          ),
        message: `${holding.name} deleted`,
      })}
    >
      {(close) => <HoldingForm holding={holding} today={today} onClose={close} />}
    </RecordMenu>
  );
}

export function WriteNoteButton({
  label = "Write a note",
  variant,
}: {
  label?: string;
  variant?: "outline";
}) {
  return (
    <AddButton label={label} variant={variant}>
      {(close) => <NoteForm onClose={close} />}
    </AddButton>
  );
}

export function AddPersonButton() {
  return <AddButton label="Add person">{(close) => <PersonForm onClose={close} />}</AddButton>;
}

export function PersonMenu({person}: {person: Person}) {
  const router = useRouter();
  const count = person.entryCount;
  return (
    <RecordMenu
      label={person.name}
      extra={
        count > 0
          ? [
              {
                label: "See entries",
                icon: BookOpenText,
                onSelect: () => router.push(`/cash/rokda?q=${encodeURIComponent(person.name)}`),
              },
            ]
          : []
      }
      confirmation={deletion("people", person._id, {
        title: `Delete ${person.name}?`,
        body:
          count > 0
            ? `${count} Rokda ${count === 1 ? "entry uses" : "entries use"} this person, so they can't be deleted until those are changed.`
            : "This removes their details for good. It can't be undone.",
        message: `${person.name} deleted`,
      })}
    >
      {(close) => <PersonForm person={person} onClose={close} />}
    </RecordMenu>
  );
}
