import type {LucideIcon} from "lucide-react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  BookOpenText,
  ChartSpline,
  Gem,
  HandCoins,
  LineChart,
  NotebookPen,
  Scale,
  Settings,
  Undo2,
  Users,
} from "lucide-react";
import type {DefaultDocumentNodeResolver, StructureResolver} from "sanity/structure";

import {
  GROQ_ACTIVE_LENT,
  GROQ_REGULAR_EXPENSE,
  GROQ_REGULAR_INCOME,
  GROQ_RETURNED,
} from "@/lib/finance/portfolio";

import {apiVersion} from "./env";
import {GOLD_SETTINGS_ID} from "./schema/goldSettings/id";
import {sanityIcon} from "./studio/icons";
import {ENTRY_TEMPLATES, type NewEntryKind} from "./studio/kinds";
import {PersonEntries} from "./studio/PersonEntries";

type SortBy = {field: string; direction: "asc" | "desc"};

/** One flat menu with the website's names, so everything is one click away. */
export const structure: StructureResolver = (S) => {
  const entries = (
    id: string,
    title: string,
    icon: LucideIcon,
    filter: string,
    newKinds: NewEntryKind[],
  ) =>
    S.listItem()
      .id(id)
      .title(title)
      .icon(sanityIcon(icon))
      .child(
        S.documentList()
          .id(id)
          .title(title)
          .apiVersion(apiVersion)
          .schemaType("transactions")
          .filter(filter)
          .defaultOrdering([{field: "transactionDate", direction: "desc"}])
          .initialValueTemplates(
            newKinds.map((kind) => S.initialValueTemplateItem(ENTRY_TEMPLATES[kind])),
          ),
      );

  const records = (type: string, title: string, icon: LucideIcon, sortBy: SortBy) =>
    S.listItem()
      .id(type)
      .title(title)
      .icon(sanityIcon(icon))
      .child(S.documentTypeList(type).id(type).title(title).defaultOrdering([sortBy]));

  const single = (id: string, title: string, icon: LucideIcon, type: string, documentId: string) =>
    S.listItem()
      .id(id)
      .title(title)
      .icon(sanityIcon(icon))
      .child(S.editor().id(id).schemaType(type).documentId(documentId).title(title));

  return S.list()
    .id("root")
    .title("100 Peti")
    .items([
      entries("transactions", "Rokda", BookOpenText, '_type == "transactions"', [
        "income",
        "expense",
        "lent",
      ]),
      entries("income", "Income", ArrowDownLeft, GROQ_REGULAR_INCOME, ["income"]),
      entries("expense", "Expense", ArrowUpRight, GROQ_REGULAR_EXPENSE, ["expense"]),
      entries("lent", "Lent out", HandCoins, GROQ_ACTIVE_LENT, ["lent"]),
      entries("returned", "Returned", Undo2, GROQ_RETURNED, []),
      S.divider(),
      records("cashNotes", "New notes", Banknote, {field: "denomination", direction: "desc"}),
      records("tradingInvestment", "Trading", LineChart, {
        field: "currentValue",
        direction: "desc",
      }),
      records("goldWealth", "Gold", Gem, {field: "purchaseDate", direction: "desc"}),
      single("goldRate", "Gold rate", Scale, "goldSettings", GOLD_SETTINGS_ID),
      S.divider(),
      records("note", "Notebook", NotebookPen, {field: "_createdAt", direction: "desc"}),
      records("intermediaries", "People", Users, {field: "name", direction: "asc"}),
      S.divider(),
      records("netWorthMonth", "Net worth history", ChartSpline, {
        field: "month",
        direction: "desc",
      }),
      single("settings", "Family name", Settings, "settings", "settings"),
    ]);
};

export const defaultDocumentNode: DefaultDocumentNodeResolver = (S, {schemaType}) =>
  schemaType === "intermediaries"
    ? S.document().views([
        S.view.form().title("Details"),
        S.view.component(PersonEntries).title("Rokda entries"),
      ])
    : S.document();
