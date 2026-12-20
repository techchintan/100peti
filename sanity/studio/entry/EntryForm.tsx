"use client";

import {useEffect, useState, type KeyboardEvent} from "react";
import {Button, Card, Flex, Stack, Text} from "@sanity/ui";
import {set, unset, type FormPatch, type ObjectInputProps} from "sanity";

import {entryKind, type EntryKind, type RokdaEntry} from "@/lib/finance/portfolio";
import {formatDate} from "@/lib/format";

import {isNewEntryKind, KINDS, type NewEntryKind} from "../kinds";
import styles from "./entry.module.css";
import {usualPerson, useUsualPeople} from "./usual-people";

type Reference = {_ref?: string};
type Entry = RokdaEntry & {sender?: Reference; receiver?: Reference; borrower?: Reference};

const CHOICES: {kind: NewEntryKind; hint: string}[] = [
  {kind: "income", hint: "Adds to cash"},
  {kind: "expense", hint: "Takes from cash"},
  {kind: "lent", hint: "Still yours"},
];

const LOCKED: Partial<Record<EntryKind, string>> = {
  returnedLoan: "This money was lent and has come back, so it doesn't count as an expense.",
  return: "This is lent money coming back, so it doesn't count as income.",
};

/** One choice at the top of the form, in place of a type here and a lent switch on another tab. */
export function EntryForm(props: ObjectInputProps) {
  const entry = props.value as Entry | undefined;
  const people = useUsualPeople();
  const kind = entry ? entryKind(entry) : "income";

  // A new entry starts where the typing does.
  const {onPathFocus} = props;
  const [isNew] = useState(() => entry?.transactionAmount == null);
  useEffect(() => {
    if (!isNew) return;
    const timer = setTimeout(() => onPathFocus(["transactionAmount"]), 150);
    return () => clearTimeout(timer);
    // Only when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew]);

  function choose(next: NewEntryKind) {
    if (props.readOnly || next === kind || !isNewEntryKind(kind)) return;
    const patches: FormPatch[] = [
      set(next === "income" ? "income" : "expense", ["transactionType"]),
      set(next === "lent", ["isBorrow"]),
    ];
    if (kind === "lent" && entry?.borrower) patches.push(unset(["borrower"]));

    // Names that were filled in for the old kind make way. Names you chose stay.
    for (const role of ["sender", "receiver"] as const) {
      const current = entry?.[role]?._ref;
      if (current && current !== usualPerson(people, kind, role)?._ref) continue;
      const usual =
        next === "lent" && role === "receiver" ? undefined : usualPerson(people, next, role);
      if (usual) patches.push(set(usual, [role]));
      else if (current) patches.push(unset([role]));
    }
    props.onChange(patches);
  }

  function chooseWithArrows(event: KeyboardEvent<HTMLDivElement>) {
    const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
    if (!step) return;
    event.preventDefault();
    const index = CHOICES.findIndex(({kind: choice}) => choice === kind);
    const next = (index + step + CHOICES.length) % CHOICES.length;
    choose(CHOICES[next].kind);
    (event.currentTarget.children[next] as HTMLElement).focus();
  }

  return (
    <Stack gap={5}>
      {isNewEntryKind(kind) ? (
        <div
          className={styles.choices}
          role="radiogroup"
          aria-label="Kind of entry"
          onKeyDown={chooseWithArrows}
        >
          {CHOICES.map(({kind: choice, hint}) => {
            const {Icon, label, className} = KINDS[choice];
            return (
              // Studio focuses the first button it finds when an entry opens. These aren't buttons,
              // so focus lands on the current kind and a stray Enter changes nothing.
              <div
                key={choice}
                role="radio"
                aria-checked={choice === kind}
                aria-disabled={props.readOnly}
                className={styles.choice}
                tabIndex={choice === kind ? 0 : -1}
                onClick={() => choose(choice)}
              >
                <Icon className={className} size={20} strokeWidth={2} />
                <span>
                  {label}
                  <small>{hint}</small>
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <Card border padding={4} radius={3} tone="suggest">
          <Stack gap={3}>
            <Text size={1} weight="semibold">
              {KINDS[kind].label}
              {entry?.returnedAt ? ` on ${formatDate(entry.returnedAt)}` : ""}
            </Text>
            <Text muted size={1}>
              {LOCKED[kind]}
            </Text>
          </Stack>
        </Card>
      )}

      {props.renderDefault(props)}

      {kind === "lent" && (
        <Card border padding={3} radius={3} tone="suggest">
          <Flex align="center" gap={3} justify="space-between" wrap="wrap">
            <Text size={1}>Got it back? Record it on the website.</Text>
            <Button as="a" href="/cash/rokda" mode="ghost" target="_blank" text="Open Rokda" />
          </Flex>
        </Card>
      )}
    </Stack>
  );
}
