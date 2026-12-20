"use client";

import {useState} from "react";

import {Field} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import type {Person} from "@/lib/finance/types";
import {parsePersonInput, type PersonInput} from "@/lib/records/record-inputs";

import {RecordForm} from "./record-form";
import {useSave} from "./use-save";

const BANK_FIELDS: {name: keyof PersonInput; label: string; numeric?: boolean}[] = [
  {name: "bankName", label: "Bank"},
  {name: "bankLocation", label: "Branch"},
  {name: "accountNumber", label: "Account number", numeric: true},
  {name: "ifscCode", label: "IFSC code"},
  {name: "swiftCode", label: "SWIFT code"},
];

export function PersonForm({person, onClose}: {person?: Person; onClose: () => void}) {
  const [showBank, setShowBank] = useState(() =>
    BANK_FIELDS.some(({name}) => Boolean(person?.[name])),
  );
  const {formRef, errors, saving, save, clearError} = useSave({
    url: "/api/records/people",
    id: person?._id,
    message: person ? "Changes saved" : "Person added",
    onSaved: onClose,
  });

  return (
    <RecordForm
      ref={formRef}
      title={person ? `Edit ${person.name}` : "Add person"}
      submitLabel={person ? "Save changes" : "Add person"}
      saving={saving}
      onSubmit={(data) => save(parsePersonInput(data))}
      onCancel={onClose}
    >
      <Field label="Name" error={errors.name}>
        {(props) => (
          <Input
            {...props}
            name="name"
            autoFocus={!person}
            autoComplete="off"
            maxLength={80}
            defaultValue={person?.name}
            onChange={() => clearError("name")}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 items-start gap-4">
        <Field label="Relationship">
          {(props) => (
            <Input
              {...props}
              name="relationship"
              autoComplete="off"
              placeholder="Brother"
              maxLength={60}
              defaultValue={person?.relationship ?? ""}
            />
          )}
        </Field>
        <Field label="Mobile number">
          {(props) => (
            <Input
              {...props}
              name="mobileNumber"
              type="tel"
              autoComplete="off"
              maxLength={30}
              defaultValue={person?.mobileNumber ?? ""}
            />
          )}
        </Field>
      </div>

      <details
        className="rounded-lg border"
        open={showBank || Boolean(errors.accountNumber)}
        onToggle={(event) => setShowBank(event.currentTarget.open)}
      >
        <summary className="cursor-pointer px-4 py-3 font-medium">Bank account</summary>
        <div className="grid grid-cols-2 items-start gap-4 px-4 pt-1 pb-4">
          {BANK_FIELDS.map(({name, label, numeric}) => (
            <Field key={name} label={label} error={errors[name]}>
              {(props) => (
                <Input
                  {...props}
                  name={name}
                  autoComplete="off"
                  inputMode={numeric ? "numeric" : undefined}
                  defaultValue={person?.[name] ?? ""}
                  onChange={() => clearError(name)}
                />
              )}
            </Field>
          ))}
        </div>
      </details>
    </RecordForm>
  );
}
