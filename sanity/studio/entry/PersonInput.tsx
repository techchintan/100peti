"use client";

import {Button, Flex, Stack} from "@sanity/ui";
import {set, useFormValue, type ObjectInputProps} from "sanity";

import {entryKind, type RokdaEntry} from "@/lib/finance/portfolio";
import type {PersonRole} from "@/lib/records/usual-people";

import {isNewEntryKind} from "../kinds";
import {useUsualPeople} from "./usual-people";

/** Sanity's own person picker, with the people you use most one tap away while it's empty. */
export function PersonInput(props: ObjectInputProps) {
  const entry = useFormValue([]) as
    | (RokdaEntry & Partial<Record<PersonRole, {_ref?: string}>>)
    | undefined;
  const people = useUsualPeople();
  const role = props.path[props.path.length - 1] as PersonRole;
  const kind = entry ? entryKind(entry) : "income";
  const isEmpty = !(props.value as {_ref?: string} | undefined)?._ref;

  const otherSide = role === "sender" ? entry?.receiver?._ref : entry?.sender?._ref;
  const options =
    isEmpty && !props.readOnly && people && isNewEntryKind(kind)
      ? people[kind][role].filter(({id}) => id !== otherSide).slice(0, 4)
      : [];

  return (
    <Stack gap={2}>
      {props.renderDefault(props)}
      {options.length > 0 && (
        <Flex gap={1} wrap="wrap">
          {options.map(({id, name}) => (
            <Button
              key={id}
              fontSize={1}
              mode="ghost"
              padding={2}
              text={name}
              onClick={() => props.onChange(set({_type: "reference", _ref: id}))}
            />
          ))}
        </Flex>
      )}
    </Stack>
  );
}
