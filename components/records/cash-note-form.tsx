"use client";

import {useState} from "react";

import {Amount} from "@/components/finance/page-shell";
import {Field, Textarea} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {getCashNoteValue} from "@/lib/finance/cash-notes";
import type {CashNote} from "@/lib/finance/types";
import {formatInr, formatNumber} from "@/lib/format";
import {toNumber} from "@/lib/parse";
import {NOTE_DENOMINATIONS, parseCashNoteInput} from "@/lib/records/record-inputs";

import {RecordForm} from "./record-form";
import {useSave} from "./use-save";

const COUNTS = [
  {name: "bundles100", label: "Bundles of 100"},
  {name: "bundles50", label: "Bundles of 50"},
  {name: "looseNotes", label: "Loose notes"},
] as const;

export function CashNoteForm({
  note,
  listed,
  today,
  onClose,
}: {
  note?: CashNote;
  /** Denominations already in the list. Each one has a single row. */
  listed: number[];
  today: string;
  onClose: () => void;
}) {
  const free = NOTE_DENOMINATIONS.filter((value) => !listed.includes(value));
  const [denomination, setDenomination] = useState(String(note?.denomination ?? free[0] ?? ""));
  const [counts, setCounts] = useState({
    bundles100: String(note?.bundles100Count ?? ""),
    bundles50: String(note?.bundles50 ?? ""),
    looseNotes: String(note?.looseNotes ?? ""),
  });
  const {formRef, errors, saving, save, clearError} = useSave({
    url: "/api/records/new-notes",
    id: note?._id,
    message: note ? "Count saved" : "Notes added",
    onSaved: onClose,
  });

  const quantities = {
    bundles100: toNumber(counts.bundles100) ?? 0,
    bundles50: toNumber(counts.bundles50) ?? 0,
    looseNotes: toNumber(counts.looseNotes) ?? 0,
  };
  const value = getCashNoteValue({denomination: Number(denomination), ...quantities});
  const total = value / (Number(denomination) || 1);

  return (
    <RecordForm
      ref={formRef}
      title={note ? `Count ₹${note.denomination} notes` : "Add notes"}
      submitLabel={note ? "Save count" : "Add notes"}
      saving={saving}
      onSubmit={(data) => save(parseCashNoteInput({...data, ...counts, denomination}, today))}
      onCancel={onClose}
    >
      {note ? null : (
        <Field label="Which note" error={errors.denomination}>
          {(props) => (
            <Select value={denomination} onValueChange={setDenomination}>
              <SelectTrigger {...props} className="h-10! w-full text-base">
                <SelectValue placeholder="Choose" />
              </SelectTrigger>
              <SelectContent>
                {free.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    ₹{option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      )}

      <div className="grid grid-cols-3 items-start gap-3">
        {COUNTS.map(({name, label}, index) => (
          <Field key={name} label={label} error={errors[name]}>
            {(props) => (
              <Input
                {...props}
                inputMode="numeric"
                autoComplete="off"
                autoFocus={index === 0}
                placeholder="0"
                value={counts[name]}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setCounts((current) => ({...current, [name]: event.target.value}));
                  clearError(name);
                }}
              />
            )}
          </Field>
        ))}
      </div>

      <p className="bg-secondary rounded-lg px-4 py-3" aria-live="polite">
        <Amount className="text-xl font-semibold">{formatInr(value)}</Amount>
        <span className="text-muted-foreground block text-sm">{formatNumber(total)} notes</span>
      </p>

      <Field label="Counted on" error={errors.lastCounted}>
        {(props) => (
          <Input
            {...props}
            name="lastCounted"
            type="date"
            max={today}
            defaultValue={today}
            onChange={() => clearError("lastCounted")}
          />
        )}
      </Field>
      <Field label="Notes">
        {(props) => (
          <Textarea
            {...props}
            name="notes"
            rows={2}
            maxLength={1000}
            defaultValue={note?.notes ?? ""}
          />
        )}
      </Field>
    </RecordForm>
  );
}
