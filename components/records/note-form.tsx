"use client";

import {useState} from "react";

import {Field, Textarea} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import type {Note} from "@/lib/notebook";
import {parseNoteInput} from "@/lib/records/record-inputs";

import {RecordForm, RupeeField} from "./record-form";
import {useSave} from "./use-save";

export function NoteForm({note, onClose}: {note?: Note; onClose: () => void}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [details, setDetails] = useState(note?.details ?? "");
  const [amount, setAmount] = useState(note?.amount?.toString() ?? "");
  const {formRef, errors, saving, save, clearError} = useSave({
    url: "/api/records/notes",
    id: note?.id,
    message: note ? "Note changed" : "Note written",
    onSaved: onClose,
  });

  function submit() {
    const unchanged =
      note &&
      title === note.title &&
      details === (note.details ?? "") &&
      amount === (note.amount?.toString() ?? "");
    // Saving the same words again would mark the note as edited today.
    if (unchanged) onClose();
    else save(parseNoteInput({title, details, amount}));
  }

  return (
    <RecordForm
      ref={formRef}
      title={note ? "Edit note" : "Write a note"}
      submitLabel={note ? "Save changes" : "Save note"}
      saving={saving}
      onSubmit={submit}
      onCancel={onClose}
    >
      <Field label="What to remember" error={errors.title}>
        {(props) => (
          <Input
            {...props}
            autoFocus
            autoComplete="off"
            placeholder="Return money to my sister"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearError("title");
            }}
          />
        )}
      </Field>
      <Field label="Details">
        {(props) => (
          <Textarea
            {...props}
            rows={4}
            maxLength={4000}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
          />
        )}
      </Field>
      <RupeeField
        label="Amount (₹)"
        value={amount}
        error={errors.amount}
        onChange={(next) => {
          setAmount(next);
          clearError("amount");
        }}
        hint={
          <span className="block">
            Optional, only to remember. It never changes your cash or net worth.
          </span>
        }
      />
    </RecordForm>
  );
}
