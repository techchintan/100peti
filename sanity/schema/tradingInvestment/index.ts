import {LineChart} from "lucide-react";
import {defineField, defineType} from "sanity";

import {formatInr, formatInrSigned} from "@/lib/format";
import {sanityIcon} from "@/sanity/studio/icons";
import {RupeeInput} from "@/sanity/studio/inputs";

export const tradingInvestment = defineType({
  name: "tradingInvestment",
  title: "Trading",
  type: "document",
  icon: sanityIcon(LineChart),
  fieldsets: [
    {name: "values", title: "Value", options: {columns: 2}},
    {name: "details", title: "Details", options: {columns: 2}},
  ],
  orderings: [
    {
      title: "Current value (high to low)",
      name: "valueDesc",
      by: [{field: "currentValue", direction: "desc"}],
    },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Name or symbol",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "investedAmount",
      title: "Invested",
      fieldset: "values",
      components: {input: RupeeInput},
      type: "number",
      validation: (Rule) => Rule.required().min(0).precision(0),
    }),
    defineField({
      name: "currentValue",
      title: "Worth now",
      fieldset: "values",
      components: {input: RupeeInput},
      type: "number",
      validation: (Rule) => Rule.required().min(0).precision(0),
    }),
    defineField({
      name: "platform",
      fieldset: "details",
      title: "Platform or broker",
      type: "string",
      description: "e.g. Zerodha, Groww, Mutual Fund AMC",
    }),
    defineField({
      name: "assetType",
      fieldset: "details",
      title: "Kind",
      type: "string",
      options: {
        list: [
          {title: "Stock", value: "stock"},
          {title: "Mutual Fund", value: "mutual-fund"},
          {title: "ETF", value: "etf"},
          {title: "Bond / FD", value: "bond"},
          {title: "Other", value: "other"},
        ],
      },
    }),
    defineField({
      name: "status",
      fieldset: "details",
      title: "Status",
      type: "string",
      initialValue: "active",
      options: {
        list: [
          {title: "Active", value: "active"},
          {title: "Sold / Closed", value: "sold"},
        ],
        layout: "radio",
      },
    }),
    defineField({
      name: "purchaseDate",
      fieldset: "details",
      title: "Bought on",
      type: "date",
      options: {dateFormat: "D MMM YYYY"},
    }),
    defineField({
      name: "notes",
      title: "Notes",
      type: "text",
      rows: 3,
    }),
  ],
  preview: {
    select: {
      name: "name",
      platform: "platform",
      investedAmount: "investedAmount",
      currentValue: "currentValue",
      status: "status",
    },
    prepare: ({name, platform, investedAmount, currentValue, status}) => ({
      title: name || "Unnamed holding",
      subtitle: [
        status === "sold" ? "Sold" : null,
        currentValue == null ? null : formatInr(currentValue),
        currentValue == null || investedAmount == null
          ? null
          : formatInrSigned(currentValue - investedAmount),
        platform,
      ]
        .filter(Boolean)
        .join(", "),
      media: sanityIcon(LineChart),
    }),
  },
});
