"use client";

import {Button, Flex, Stack, Text} from "@sanity/ui";
import {set, type NumberInputProps, type StringInputProps} from "sanity";

import {amountInWords, formatInr, todayInIndia} from "@/lib/format";

/** Spells the amount out underneath, so an extra zero is easy to spot. */
export function RupeeInput(props: NumberInputProps) {
  return (
    <Stack gap={3}>
      {props.renderDefault(props)}
      {props.value ? (
        <Text muted size={1}>
          {formatInr(props.value)}
          {props.value >= 1000 ? `, ${amountInWords(props.value)}` : ""}
        </Text>
      ) : null}
    </Stack>
  );
}

function yesterday(today: string) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** A date with Today and Yesterday beside the calendar. */
export function RecentDateInput(props: StringInputProps) {
  const today = todayInIndia();
  const shortcuts = [
    {label: "Today", value: today},
    {label: "Yesterday", value: yesterday(today)},
  ];

  return (
    <Stack gap={2}>
      {props.renderDefault(props)}
      {!props.readOnly && (
        <Flex gap={1}>
          {shortcuts.map(({label, value}) => (
            <Button
              key={label}
              aria-pressed={props.value === value}
              fontSize={1}
              mode="ghost"
              padding={2}
              selected={props.value === value}
              text={label}
              onClick={() => props.onChange(set(value))}
            />
          ))}
        </Flex>
      )}
    </Stack>
  );
}
