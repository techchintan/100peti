"use client";

import {useEffect, useState} from "react";
import {Box, Card, Flex, Spinner, Stack, Text} from "@sanity/ui";
import {useClient} from "sanity";
import {IntentLink} from "sanity/router";
import type {UserViewComponent} from "sanity/structure";

import {entryKind, isMoneyIn, type RokdaEntry} from "@/lib/finance/portfolio";
import {formatDate, formatInr, formatInrSigned} from "@/lib/format";

import {apiVersion} from "../env";
import {KINDS} from "./kinds";
import styles from "./kinds.module.css";

type Entry = RokdaEntry & {_id: string; transactionDate?: string};

const QUERY = `*[_type == "transactions" && references($id)] | order(transactionDate desc) {
  _id, transactionDate, transactionType, transactionAmount, transactionDescription,
  isBorrow, returnedAt, isReturn
}`;

/** Every Rokda entry a person is part of, beside their details. */
export const PersonEntries: UserViewComponent = ({documentId}) => {
  const client = useClient({apiVersion});
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    client
      .fetch<Entry[]>(QUERY, {id: documentId}, {perspective: "published"})
      .then((rows) => active && setEntries(rows))
      .catch((error: unknown) => {
        console.error("Entries didn't load:", error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [client, documentId]);

  if (failed || !entries) {
    return (
      <Flex align="center" justify="center" padding={6}>
        {failed ? (
          <Text muted>The entries didn&apos;t load. Reload Studio.</Text>
        ) : (
          <Spinner muted />
        )}
      </Flex>
    );
  }
  if (entries.length === 0) {
    return (
      <Box padding={5}>
        <Text muted>No Rokda entries with this person yet.</Text>
      </Box>
    );
  }

  const sum = (kind: string) =>
    entries.reduce(
      (total, entry) => total + (entryKind(entry) === kind ? entry.transactionAmount : 0),
      0,
    );
  const totals = [
    {kind: "income", amount: sum("income")},
    {kind: "expense", amount: sum("expense")},
    {kind: "lent", amount: sum("lent")},
  ] as const;

  return (
    <Stack gap={4} padding={4}>
      <Flex gap={5} padding={2} wrap="wrap">
        {totals
          .filter(({amount}) => amount > 0)
          .map(({kind, amount}) => (
            <Stack key={kind} gap={3}>
              <Text muted size={1}>
                {KINDS[kind].label}
              </Text>
              <Text size={2} weight="semibold">
                <span className={KINDS[kind].className}>{formatInr(amount)}</span>
              </Text>
            </Stack>
          ))}
      </Flex>
      <Stack as="ul" gap={1}>
        {entries.map((entry) => {
          const kind = entryKind(entry);
          const {label, className} = KINDS[kind];
          const amount = entry.transactionAmount;
          return (
            <Card
              key={entry._id}
              as={IntentLink}
              data-as="a"
              intent="edit"
              params={{id: entry._id, type: "transactions"}}
              padding={3}
              radius={2}
            >
              <Stack gap={3}>
                <Text size={1} weight="medium">
                  <span className={styles.row}>
                    <span>{entry.transactionDescription?.trim() || label}</span>
                    <span className={className}>
                      {formatInrSigned(isMoneyIn(kind) ? amount : -amount)}
                    </span>
                  </span>
                </Text>
                <Text muted size={1}>
                  {formatDate(entry.transactionDate)}, {label.toLowerCase()}
                </Text>
              </Stack>
            </Card>
          );
        })}
      </Stack>
    </Stack>
  );
};
