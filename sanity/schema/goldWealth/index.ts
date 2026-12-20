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
import {RupeeInput} from "@/sanity/studio/inputs";

export const goldWealth = defineType({
  name: "goldWealth",
  title: "Gold",
  type: "document",
  icon: sanityIcon(Gem),
  fieldsets: [
    {name: "gold", title: "The gold", options: {columns: 2}},
    {name: "purchase", title: "Purchase", options: {columns: 2}},
    {name: "keeping", title: "Who has it and where", options: {columns: 2}},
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
      title: "Name",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "goldType",
      title: "Type",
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
      fieldset: "gold",
      title: "What it is",
      type: "string",
      options: {
        list: Object.values(GOLD_CATEGORIES)
          .flat()
          .map(({label, value}) => ({title: label, value})),
      },
    }),
    defineField({
      name: "weightGrams",
      fieldset: "gold",
      title: "Weight in grams",
      type: "number",
      description: "Net gold weight, without stones. The website shows it in tola too.",
      validation: (Rule) => Rule.required().positive(),
    }),
    defineField({
      name: "purity",
      fieldset: "gold",
      title: "Purity",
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
      fieldset: "gold",
      title: "HUID",
      type: "string",
      description: "The 6-character hallmark ID stamped on the piece.",
    }),
    defineField({
      name: "owner",
      fieldset: "keeping",
      title: "Belongs to",
      type: "string",
    }),
    defineField({
      name: "location",
      fieldset: "keeping",
      title: "Kept at",
      type: "string",
      description: "Like home locker or bank locker.",
    }),
    defineField({
      name: "notes",
      title: "Notes",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "purchaseDate",
      fieldset: "purchase",
      title: "Bought on",
      type: "date",
      options: {dateFormat: "D MMM YYYY"},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "seller",
      fieldset: "purchase",
      title: "Bought from",
      type: "string",
    }),
    defineField({
      name: "purchasePrice",
      fieldset: "purchase",
      title: "Price paid",
      type: "number",
      components: {input: RupeeInput},
      description: "Full amount, with making charges and GST. Use 0 for a gift.",
      validation: (Rule) => Rule.required().min(0).precision(0),
    }),
    defineField({
      name: "makingCharges",
      fieldset: "purchase",
      title: "Making charges",
      type: "number",
      components: {input: RupeeInput},
      description: "The part of the price that was making charges.",
      validation: (Rule) => Rule.min(0).precision(0),
    }),
    defineField({
      name: "valueOverride",
      fieldset: "purchase",
      title: "Value today",
      type: "number",
      components: {input: RupeeInput},
      description: "Leave empty to work it out from the gold rate.",
      validation: (Rule) => Rule.min(0).precision(0),
    }),
    defineField({
      name: "invoices",
      title: "Invoices",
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
