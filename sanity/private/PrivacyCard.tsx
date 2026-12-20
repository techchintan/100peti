"use client";

import {useEffect, useState} from "react";
import {Button, Card, Flex, Stack, Text} from "@sanity/ui";
import {Download, ShieldAlert, ShieldCheck} from "lucide-react";
import {useClient} from "sanity";

import {apiVersion} from "../env";
import {fetchExposed, moveAllToPrivate, type RawDocument} from "./move-to-private";

type State =
  | {step: "checking"}
  | {step: "exposed"; documents: RawDocument[]; savedCopy: boolean; confirming: boolean}
  | {step: "moving"}
  | {step: "private"; moved: number}
  | {step: "problem"; message: string};

function downloadCopy(documents: RawDocument[]) {
  const lines = documents.map((document) => JSON.stringify(document)).join("\n");
  const url = URL.createObjectURL(new Blob([lines], {type: "application/x-ndjson"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = `100peti-backup-${new Date().toISOString().slice(0, 10)}.ndjson`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A draft is never public, even before it has a private ID. It only moves along with the rest. */
const readable = (documents: RawDocument[]) =>
  documents.filter(({_id}) => !_id.startsWith("drafts.")).length;

/** Shows how many personal records the public can read, and moves them out of reach. */
export function PrivacyCard({onMoved}: {onMoved?: () => void}) {
  const client = useClient({apiVersion});
  const [state, setState] = useState<State>({step: "checking"});

  useEffect(() => {
    let active = true;
    fetchExposed(client)
      .then((documents) => {
        if (!active) return;
        setState(
          readable(documents) === 0
            ? {step: "private", moved: 0}
            : {step: "exposed", documents, savedCopy: false, confirming: false},
        );
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setState({step: "problem", message: "Couldn't check your records. Reload."});
      });
    return () => {
      active = false;
    };
  }, [client]);

  async function moveAll() {
    setState({step: "moving"});
    try {
      const {moved, changed, different} = await moveAllToPrivate(client);
      onMoved?.();
      setState(
        changed.length === 0 && different === 0
          ? {step: "private", moved}
          : {
              step: "problem",
              message: `Moved, but ${different} records or these totals differ: ${changed.join(", ") || "none"}. Check them against your backup.`,
            },
      );
    } catch (error) {
      console.error("Move failed:", error);
      const reason = error instanceof Error ? ` (${error.message})` : "";
      setState({step: "problem", message: `Nothing was changed${reason}. Reload and try again.`});
    }
  }

  // Nothing to say while it's checking, or when there was nothing to move.
  if (state.step === "checking" || (state.step === "private" && state.moved === 0)) return null;

  if (state.step === "private") {
    return (
      <Card border padding={4} radius={3} tone="positive">
        <Flex align="center" gap={3}>
          <ShieldCheck size={20} />
          <Text size={1} weight="medium">
            {`${state.moved} records are now private. Every total is unchanged.`}
          </Text>
        </Flex>
      </Card>
    );
  }

  if (state.step === "problem") {
    return (
      <Card border padding={4} radius={3} tone="critical">
        <Text size={1}>{state.message}</Text>
      </Card>
    );
  }

  const moving = state.step === "moving";
  const exposed = state.step === "exposed" ? state : null;

  return (
    <Card border padding={4} radius={3} tone="caution">
      <Stack gap={4}>
        <Flex align="center" gap={3}>
          <ShieldAlert size={20} />
          <Text size={2} weight="semibold">
            {moving
              ? "Making your records private…"
              : `Anyone can read ${readable(exposed?.documents ?? [])} of your records`}
          </Text>
        </Flex>
        <Text muted size={1}>
          This gives each record a private ID. Amounts, dates and names stay the same, and either
          every record moves or none does. Download a copy first.
        </Text>
        <Flex gap={2} wrap="wrap">
          <Button
            disabled={moving}
            icon={Download}
            mode="ghost"
            text="Download a copy"
            onClick={() => {
              if (!exposed) return;
              downloadCopy(exposed.documents);
              setState({...exposed, savedCopy: true});
            }}
          />
          {exposed?.confirming ? (
            <>
              <Button tone="primary" text="Yes, move them now" onClick={moveAll} />
              <Button
                mode="bleed"
                text="Cancel"
                onClick={() => setState({...exposed, confirming: false})}
              />
            </>
          ) : (
            <Button
              disabled={moving || !exposed?.savedCopy}
              loading={moving}
              text="Make private"
              tone="primary"
              onClick={() => exposed && setState({...exposed, confirming: true})}
            />
          )}
        </Flex>
      </Stack>
    </Card>
  );
}
