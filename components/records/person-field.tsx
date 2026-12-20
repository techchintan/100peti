"use client";

import {useState} from "react";

import {Field} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {PersonChoice, PersonOption} from "@/lib/records/people";
import type {RankedPerson} from "@/lib/records/usual-people";

const NOBODY = "nobody";
const SOMEONE_NEW = "new";

/** Pick someone, or type a new name that's added to People along with the entry. */
export function PersonField({
  label,
  value,
  onChange,
  people,
  suggestions,
  error,
  required = false,
}: {
  label: string;
  value: PersonChoice;
  onChange: (value: PersonChoice) => void;
  people: PersonOption[];
  suggestions: RankedPerson[];
  error?: string;
  required?: boolean;
}) {
  const [isNew, setIsNew] = useState(() => value != null && "name" in value);
  const selected = isNew ? SOMEONE_NEW : value && "id" in value ? value.id : "";

  return (
    <div className="min-w-0 space-y-2">
      <Field label={label} error={isNew ? undefined : error}>
        {(props) => (
          <Select
            value={selected}
            onValueChange={(next) => {
              setIsNew(next === SOMEONE_NEW);
              onChange(next === SOMEONE_NEW || next === NOBODY ? null : {id: next});
            }}
          >
            <SelectTrigger {...props} className="h-10! w-full text-base">
              <SelectValue placeholder="Choose" />
            </SelectTrigger>
            <SelectContent>
              {required ? null : <SelectItem value={NOBODY}>Nobody</SelectItem>}
              {people.map(({_id, name}) => (
                <SelectItem key={_id} value={_id}>
                  {name}
                </SelectItem>
              ))}
              <SelectSeparator />
              <SelectItem value={SOMEONE_NEW}>Someone new</SelectItem>
            </SelectContent>
          </Select>
        )}
      </Field>

      {isNew ? (
        <Field label="Their name" error={error}>
          {(props) => (
            <Input
              {...props}
              autoFocus
              autoComplete="off"
              maxLength={80}
              value={value && "name" in value ? value.name : ""}
              onChange={(event) => onChange({name: event.target.value})}
            />
          )}
        </Field>
      ) : !value && suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.slice(0, 3).map(({id, name}) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({id})}
              className="hover:bg-secondary focus-visible:ring-ring cursor-pointer rounded-full border px-3 py-1 text-sm font-medium outline-none focus-visible:ring-2"
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
