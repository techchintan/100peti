import {defineField, defineType} from "sanity";

import {entryKind, entryParties, isMoneyIn, type RokdaEntry} from "@/lib/finance/portfolio";
import {formatDate, formatInrSigned, todayInIndia} from "@/lib/format";
import {EntryForm} from "@/sanity/studio/entry/EntryForm";
import {PersonInput} from "@/sanity/studio/entry/PersonInput";
import {StudioIcons} from "@/sanity/studio/icons";
import {RecentDateInput, RupeeInput} from "@/sanity/studio/inputs";
import {KINDS} from "@/sanity/studio/kinds";

export const transactions = defineType({
  name: "transactions",
  title: "Rokda entry",
  type: "document",
  icon: StudioIcons.receipt,
  __experimental_formPreviewTitle: false,
  components: {input: EntryForm},
  fieldsets: [{name: "people", title: "Who", options: {columns: 2}}],
  orderings: [
    {
      title: "Newest first",
      name: "dateDesc",
      by: [{field: "transactionDate", direction: "desc"}],
    },
    {
      title: "Oldest first",
      name: "dateAsc",
      by: [{field: "transactionDate", direction: "asc"}],
    },
    {
      title: "Largest amount",
      name: "amountDesc",
      by: [{field: "transactionAmount", direction: "desc"}],
    },
    {
      title: "Smallest amount",
      name: "amountAsc",
      by: [{field: "transactionAmount", direction: "asc"}],
    },
  ],
  fields: [
    // EntryForm sets these two together, as one choice at the top of the form.
    defineField({
      name: "transactionType",
      title: "Type",
      type: "string",
      hidden: true,
      initialValue: "income",
      validation: (Rule) => Rule.required(),
      options: {
        list: [
          {title: "Income", value: "income"},
          {title: "Expense", value: "expense"},
        ],
      },
    }),
    defineField({
      name: "isBorrow",
      title: "Lent money",
      type: "boolean",
      hidden: true,
      initialValue: false,
      validation: (Rule) =>
        Rule.custom((value, context) =>
          value && context.document?.transactionType !== "expense"
            ? "Choose Lent at the top of the form"
            : true,
        ),
    }),
    defineField({
      name: "transactionAmount",
      title: "Amount",
      type: "number",
      components: {input: RupeeInput},
      validation: (Rule) => [
        Rule.required().error("Enter the amount"),
        Rule.positive().error("Enter an amount above 0"),
        Rule.precision(0).error("Enter whole rupees, without paise"),
      ],
    }),
    defineField({
      name: "transactionDescription",
      title: "What it was for",
      type: "text",
      rows: 2,
      // Older returned loans are only recognised by these words, so they can't be reworded here.
      readOnly: ({document}) => {
        const entry = document as unknown as RokdaEntry | undefined;
        if (!entry || entry.returnedAt || entry.isReturn != null) return false;
        return ["returnedLoan", "return"].includes(entryKind(entry));
      },
    }),
    defineField({
      name: "transactionDate",
      title: "Date",
      type: "date",
      options: {dateFormat: "D MMM YYYY"},
      initialValue: () => todayInIndia(),
      components: {input: RecentDateInput},
      validation: (Rule) => [
        Rule.required().error("Choose a date"),
        Rule.custom((value) =>
          typeof value === "string" && value > todayInIndia() ? "This date is in the future" : true,
        ).warning(),
      ],
    }),
    defineField({
      name: "borrower",
      title: "Lent to",
      type: "reference",
      to: [{type: "intermediaries"}],
      components: {input: PersonInput},
      hidden: ({document}) => !document?.isBorrow && !document?.returnedAt,
      validation: (Rule) =>
        Rule.custom((value, context) =>
          context.document?.isBorrow && !value ? "Choose who has the money" : true,
        ),
    }),
    defineField({
      name: "sender",
      title: "From",
      type: "reference",
      to: [{type: "intermediaries"}],
      fieldset: "people",
      components: {input: PersonInput},
    }),
    defineField({
      name: "receiver",
      title: "To",
      type: "reference",
      to: [{type: "intermediaries"}],
      fieldset: "people",
      components: {input: PersonInput},
      // "Lent to" already says it.
      hidden: ({document}) => {
        const to = (document?.receiver as {_ref?: string} | undefined)?._ref;
        const borrower = (document?.borrower as {_ref?: string} | undefined)?._ref;
        return Boolean(document?.isBorrow) && (!to || to === borrower);
      },
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const from = (context.document?.sender as {_ref?: string} | undefined)?._ref;
          const to = (value as {_ref?: string} | undefined)?._ref;
          return to && to === from ? "From and To are the same person" : true;
        }).warning(),
    }),
    // Set by "Record return" on the website.
    defineField({name: "returnedAt", title: "Returned on", type: "date", hidden: true}),
    defineField({
      name: "returnOf",
      title: "The loan this pays back",
      type: "reference",
      to: [{type: "transactions"}],
      hidden: true,
    }),
    defineField({name: "isReturn", title: "Lent money back", type: "boolean", hidden: true}),
  ],
  preview: {
    select: {
      transactionDate: "transactionDate",
      transactionAmount: "transactionAmount",
      sender: "sender.name",
      receiver: "receiver.name",
      borrower: "borrower.name",
      transactionType: "transactionType",
      isBorrow: "isBorrow",
      returnedAt: "returnedAt",
      isReturn: "isReturn",
      transactionDescription: "transactionDescription",
    },
    prepare: ({
      transactionDate,
      transactionAmount = 0,
      transactionDescription,
      sender,
      receiver,
      borrower,
      ...entry
    }) => {
      const transaction = {...entry, transactionAmount, transactionDescription};
      const kind = entryKind(transaction as RokdaEntry);
      const {Icon, label, className} = KINDS[kind];
      const people = entryParties({
        ...(transaction as RokdaEntry),
        sender: {name: sender},
        receiver: {name: receiver},
        borrower: {name: borrower},
      });
      return {
        title: transactionDescription?.trim() || label,
        subtitle: [
          formatInrSigned(isMoneyIn(kind) ? transactionAmount : -transactionAmount),
          transactionDate ? formatDate(transactionDate) : "No date",
          people,
        ]
          .filter(Boolean)
          .join(", "),
        media: <Icon className={className} size={18} strokeWidth={2} />,
      };
    },
  },
});
