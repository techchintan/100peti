import {Gem} from "lucide-react";
import {defineArrayMember, defineField, defineType} from "sanity";

import {
  categoryLabel,
  GOLD_CATEGORIES,
  GOLD_PURITIES,
  GOLD_TYPES,
  type GoldType,
} from "@/lib/finance/gold";
import {sanityIcon} from "@/sanity/studio/icons";

export const goldWealth = defineType({
  name: "goldWealth",
  title: "Gold Wealth",
  type: "document",
  icon: sanityIcon(Gem),
  groups: [
    {name: "details", title: "Details", default: true},
    {name: "values", title: "Values"},
    {name: "invoices", title: "Invoices"},
  ],
  orderings: [
    {
      title: "Purchase date (newest first)",
      name: "purchaseDateDesc",
      by: [{field: "purchaseDate", direction: "desc"}],
    },
    {
      title: "Weight (high to low)",
      name: "weightDesc",
      by: [{field: "weightGrams", direction: "desc"}],
    },
  ],
  fields: [
    defineField({
      name: "itemName",
      title: "Item Name",
      group: "details",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "goldType",
      title: "Type",
      group: "details",
      type: "string",
      initialValue: "ornament",
      validation: (Rule) => Rule.required(),
      options: {
        layout: "radio",
        direction: "horizontal",
        list: GOLD_TYPES.map(({label, value}) => ({title: label, value})),
      },
    }),
    defineField({
      name: "category",
      title: "What it is",
      group: "details",
      type: "string",
      options: {
        list: Object.values(GOLD_CATEGORIES)
          .flat()
          .map(({label, value}) => ({title: label, value})),
      },
    }),
    defineField({
      name: "weightGrams",
      title: "Weight (grams)",
      group: "details",
      type: "number",
      description: "Net gold weight, without stones. The website shows it in tola too.",
      validation: (Rule) => Rule.required().positive(),
    }),
    defineField({
      name: "purity",
      title: "Purity",
      group: "details",
      type: "string",
      initialValue: "22k",
      validation: (Rule) => Rule.required(),
      options: {
        list: GOLD_PURITIES.map(({label, hallmark, value}) => ({
          title: `${label} (${hallmark})`,
          value,
        })),
      },
    }),
    defineField({
      name: "huid",
      title: "HUID",
      group: "details",
      type: "string",
      description: "The 6-character hallmark ID stamped on the piece.",
    }),
    defineField({
      name: "owner",
      title: "Belongs to",
      group: "details",
      type: "string",
    }),
    defineField({
      name: "location",
      title: "Kept at",
      group: "details",
      type: "string",
      description: "e.g. Home locker, Bank locker",
    }),
    defineField({
      name: "notes",
      title: "Notes",
      group: "details",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "purchaseDate",
      title: "Purchase Date",
      group: "values",
      type: "date",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "seller",
      title: "Bought from",
      group: "values",
      type: "string",
    }),
    defineField({
      name: "purchasePrice",
      title: "Price Paid (INR)",
      group: "values",
      type: "number",
      description: "Full amount, with making charges and GST. Use 0 for a gift.",
      validation: (Rule) => Rule.required().min(0).precision(0),
    }),
    defineField({
      name: "makingCharges",
      title: "Making Charges (INR)",
      group: "values",
      type: "number",
      description: "The part of the price that was making charges.",
      validation: (Rule) => Rule.min(0).precision(0),
    }),
    defineField({
      name: "valueOverride",
      title: "Value Today (INR)",
      group: "values",
      type: "number",
      description: "Leave empty to work it out from the gold rate.",
      validation: (Rule) => Rule.min(0).precision(0),
    }),
    defineField({
      name: "invoices",
      title: "Invoices",
      group: "invoices",
      type: "array",
      readOnly: true,
      description:
        "Add and open invoices on the website. Files are encrypted before they get here.",
      of: [
        defineArrayMember({
          type: "object",
          name: "goldInvoice",
          fields: [
            defineField({name: "name", title: "File name", type: "string"}),
            defineField({name: "contentType", title: "File type", type: "string"}),
            defineField({name: "size", title: "Size (bytes)", type: "number"}),
            defineField({name: "uploadedAt", title: "Uploaded", type: "datetime"}),
            defineField({name: "file", title: "Encrypted file", type: "file", hidden: true}),
            defineField({name: "fileKey", title: "File key", type: "string", hidden: true}),
          ],
          preview: {select: {title: "name", subtitle: "contentType"}},
        }),
      ],
    }),
  ],
  preview: {
    select: {
      itemName: "itemName",
      goldType: "goldType",
      category: "category",
      weightGrams: "weightGrams",
      purity: "purity",
    },
    prepare: ({itemName, goldType, category, weightGrams, purity}) => ({
      title: itemName || "Gold item",
      subtitle: [
        categoryLabel((goldType ?? "ornament") as GoldType, category),
        weightGrams ? `${weightGrams} g` : null,
        purity?.toUpperCase(),
      ]
        .filter(Boolean)
        .join(", "),
      media: sanityIcon(Gem),
    }),
  },
});
