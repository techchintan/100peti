"use client";

import {codeInput} from "@sanity/code-input";
import {visionTool} from "@sanity/vision";
import {LayoutDashboard} from "lucide-react";
import {defineConfig, type Template} from "sanity";
import {structureTool} from "sanity/structure";

import {apiVersion, dataset, projectId} from "./sanity/env";
import {isPrivateType} from "./sanity/private/private-ids";
import {withPrivatePublish} from "./sanity/private/publish-action";
import {schema} from "./sanity/schema";
import {defaultDocumentNode, structure} from "./sanity/structure";
import {usualParties} from "./sanity/studio/entry/usual-people";
import {sanityIcon} from "./sanity/studio/icons";
import {ENTRY_TEMPLATES, KINDS, type NewEntryKind} from "./sanity/studio/kinds";
import {Overview} from "./sanity/studio/overview/Overview";
import {PetiIcon} from "./sanity/studio/PetiIcon";
import {StudioNavbar} from "./sanity/studio/StudioNavbar";
import {theme} from "./sanity/studio/theme";
import {TransactionTypeBadge} from "./sanity/studio/TransactionBadges";

const singletonActions = new Set(["publish", "discardChanges", "restore"]);
const singletonTypes = new Set(["home", "settings", "goldSettings"]);
/** Nothing to create from "+": one-off pages, and the months the website saves by itself. */
const notCreatable = new Set([...singletonTypes, "netWorthMonth", "transactions"]);

const entryTemplate = (kind: NewEntryKind): Template => ({
  id: ENTRY_TEMPLATES[kind],
  title: kind === "lent" ? "Lent money" : KINDS[kind].label,
  schemaType: "transactions",
  icon: sanityIcon(KINDS[kind].Icon),
  value: async (
    _params: unknown,
    {getClient}: {getClient: (options: {apiVersion: string}) => Parameters<typeof usualParties>[0]},
  ) => ({
    transactionType: kind === "income" ? "income" : "expense",
    isBorrow: kind === "lent",
    ...(await usualParties(getClient({apiVersion}), kind)),
  }),
});

export default defineConfig({
  title: "100 Peti",
  name: "finance-tracker",
  basePath: "/studio",
  icon: PetiIcon,
  theme,
  projectId,
  dataset,
  plugins: [
    structureTool({title: "Records", structure, defaultDocumentNode}),
    visionTool({defaultApiVersion: apiVersion}),
    codeInput(),
  ],
  // First in the list, so it's what Studio opens on.
  tools: (tools) => [
    {name: "overview", title: "Overview", icon: sanityIcon(LayoutDashboard), component: Overview},
    ...tools,
  ],
  // For teams. One person keeping accounts only needs to publish.
  releases: {enabled: false},
  scheduledDrafts: {enabled: false},
  tasks: {enabled: false},
  announcements: {enabled: false},
  studio: {components: {navbar: StudioNavbar}},
  document: {
    comments: {enabled: false},
    actions: (input, {schemaType}) => {
      if (singletonTypes.has(schemaType)) {
        return input.filter(({action}) => action && singletonActions.has(action));
      }
      if (schemaType === "netWorthMonth") return [];
      return (
        input
          // Unpublishing would quietly drop an entry from every total. Delete says what it does.
          .filter(({action}) => !(action === "unpublish" && isPrivateType(schemaType)))
          .map((action) => (action.action === "publish" ? withPrivatePublish(action) : action))
      );
    },
    badges: (prev, {schemaType}) =>
      schemaType === "transactions" ? [...prev, TransactionTypeBadge] : prev,
  },
  schema: {
    types: schema.types,
    templates: (templates) => [
      entryTemplate("income"),
      entryTemplate("expense"),
      entryTemplate("lent"),
      ...templates.filter(({schemaType}) => !notCreatable.has(schemaType)),
    ],
  },
});
