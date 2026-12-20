"use client";

import {useMemo, useState} from "react";

import {SegmentedControl} from "@/components/finance/chart-shell";
import {Amount} from "@/components/finance/page-shell";
import {Button} from "@/components/ui/button";
import {Field, Textarea} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {entryKind, type RokdaEntry} from "@/lib/finance/portfolio";
import {formatInr} from "@/lib/format";
import {toNumber} from "@/lib/parse";
import {
  ENTRY_KINDS,
  parseEntryInput,
  parseSettledEntryInput,
  type WritableKind,
} from "@/lib/records/entry-input";
import type {PersonChoice, PersonOption} from "@/lib/records/people";
import {
  rankPeople,
  usualPersonId,
  type PartyRow,
  type PersonRole,
} from "@/lib/records/usual-people";
import {cn} from "@/lib/utils";

import {PersonField} from "./person-field";
import {RecordForm, RupeeField} from "./record-form";
import {useSave} from "./use-save";

type Party = {_id: string; name?: string | null} | null;
export type EditableEntry = RokdaEntry & {
  _id: string;
  transactionDate: string;
  sender: Party;
  receiver: Party;
  borrower: Party;
};

/** What the form needs to know about the rest of the books. */
export type EntryContext = {
  entries: EditableEntry[];
  people: PersonOption[];
  cash: number;
  today: string;
};

const asChoice = (party: Party | undefined): PersonChoice => (party ? {id: party._id} : null);
const sameChoice = (a: PersonChoice, b: PersonChoice) => JSON.stringify(a) === JSON.stringify(b);

/** What this entry does to cash at home. */
const cashEffect = (kind: WritableKind, amount: number) => (kind === "income" ? amount : -amount);

export function EntryForm({
  entry,
  context: {entries, people, cash, today},
  onClose,
}: {
  entry?: EditableEntry;
  context: EntryContext;
  onClose: () => void;
}) {
  const usual = useMemo(() => {
    const rows: Record<WritableKind, PartyRow[]> = {income: [], expense: [], lent: []};
    for (const row of entries) {
      const kind = entryKind(row);
      if (!(kind in rows)) continue;
      rows[kind as WritableKind].push({
        sender: row.sender?._id,
        receiver: row.receiver?._id,
        borrower: row.borrower?._id,
      });
    }
    return rankPeople(rows, people);
  }, [entries, people]);

  const usualChoice = (kind: WritableKind, role: PersonRole): PersonChoice => {
    const id = usualPersonId(usual, kind, role);
    return id ? {id} : null;
  };

  const savedKind = entry ? entryKind(entry) : null;
  const isSettled = savedKind === "returnedLoan" || savedKind === "return";
  const startKind: WritableKind =
    savedKind === "income" || savedKind === "lent" ? savedKind : "expense";

  const [kind, setKind] = useState<WritableKind>(startKind);
  const [amount, setAmount] = useState(entry?.transactionAmount.toString() ?? "");
  const [date, setDate] = useState(entry?.transactionDate ?? today);
  const [description, setDescription] = useState(entry?.transactionDescription ?? "");
  const [sender, setSender] = useState(() =>
    entry ? asChoice(entry.sender) : usualChoice(startKind, "sender"),
  );
  const [receiver, setReceiver] = useState(() =>
    entry ? asChoice(entry.receiver) : usualChoice(startKind, "receiver"),
  );
  const [borrower, setBorrower] = useState(() => asChoice(entry?.borrower));

  const {formRef, errors, saving, save, clearError} = useSave({
    url: "/api/entries",
    id: entry?._id,
    message: entry ? "Changes saved" : `${ENTRY_KINDS.find((k) => k.value === kind)?.label} added`,
    onSaved: onClose,
  });

  function switchKind(next: WritableKind) {
    // Names that were filled in for the old kind make way. Names you chose stay.
    if (!sender || sameChoice(sender, usualChoice(kind, "sender"))) {
      setSender(usualChoice(next, "sender"));
    }
    if (!receiver || sameChoice(receiver, usualChoice(kind, "receiver"))) {
      setReceiver(usualChoice(next, "receiver"));
    }
    setKind(next);
    clearError("borrower");
    clearError("receiver");
  }

  function startAnother() {
    setAmount("");
    setDescription("");
    setBorrower(null);
    formRef.current?.querySelector<HTMLInputElement>("input[inputmode=numeric]")?.focus();
  }

  const read = () =>
    isSettled
      ? parseSettledEntryInput({date, description}, today)
      : parseEntryInput({kind, amount, date, description, sender, receiver, borrower}, today);

  const amountNumber = toNumber(amount);
  const before = entry ? cash - cashEffect(startKind, entry.transactionAmount) : cash;
  const cashAfter = amountNumber ? before + cashEffect(kind, amountNumber) : null;

  return (
    <RecordForm
      ref={formRef}
      title={entry ? "Edit entry" : "Add entry"}
      submitLabel={entry ? "Save changes" : "Add entry"}
      saving={saving}
      onSubmit={() => save(read())}
      onCancel={onClose}
      secondary={
        entry ? null : (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => save(read(), startAnother)}
          >
            Save, add another
          </Button>
        )
      }
    >
      {isSettled && entry ? (
        <p className="bg-secondary rounded-lg px-4 py-3">
          <Amount className="font-semibold">{formatInr(entry.transactionAmount)}</Amount>{" "}
          {savedKind === "return" ? "came back from a loan." : "was lent and has come back."} To
          change the amount, undo the return first.
        </p>
      ) : (
        <>
          <SegmentedControl
            label="Kind of entry"
            value={kind}
            onChange={switchKind}
            options={ENTRY_KINDS.map(({value, label}) => ({value, label}))}
            className="[&>button]:flex-1"
          />
          <RupeeField
            label="Amount (₹)"
            value={amount}
            onChange={(next) => {
              setAmount(next);
              clearError("amount");
            }}
            error={errors.amount}
            autoFocus={!entry}
            hint={
              cashAfter != null ? (
                <span className={cn("block", cashAfter < 0 && "text-destructive font-medium")}>
                  Cash at home will be <Amount>{formatInr(cashAfter)}</Amount>
                </span>
              ) : null
            }
          />
        </>
      )}

      <Field label="What it was for" error={errors.description}>
        {(props) => (
          <Textarea
            {...props}
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              clearError("description");
            }}
          />
        )}
      </Field>

      <Field label="Date" error={errors.date}>
        {(props) => (
          <Input
            {...props}
            type="date"
            max={today}
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              clearError("date");
            }}
          />
        )}
      </Field>

      {isSettled ? null : (
        <div className="grid grid-cols-2 items-start gap-4">
          <PersonField
            key={`sender-${kind}`}
            label="From"
            value={sender}
            onChange={setSender}
            people={people}
            suggestions={usual[kind].sender}
          />
          {kind === "lent" ? (
            <PersonField
              key="borrower"
              label="Lent to"
              value={borrower}
              onChange={(next) => {
                setBorrower(next);
                clearError("borrower");
              }}
              people={people}
              suggestions={usual.lent.borrower}
              error={errors.borrower}
              required
            />
          ) : (
            <PersonField
              key={`receiver-${kind}`}
              label="To"
              value={receiver}
              onChange={(next) => {
                setReceiver(next);
                clearError("receiver");
              }}
              people={people}
              suggestions={usual[kind].receiver}
              error={errors.receiver}
            />
          )}
        </div>
      )}
    </RecordForm>
  );
}
