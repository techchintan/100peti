import {Banknote} from "lucide-react";
import {defineField, defineType} from "sanity";

import {formatInr, formatNumber, todayInIndia} from "@/lib/format";
import {sanityIcon} from "@/sanity/studio/icons";
import {RecentDateInput} from "@/sanity/studio/inputs";

import {
  ComputedQuantityInput,
  formatBundleBreakdown,
  getNoteQuantity,
  MAX_LOOSE_NOTES,
} from "./ComputedQuantity";

export const NOTE_DENOMINATIONS = [10, 20, 50, 100, 200, 500] as const;

export const cashNotes = defineType({
  name: "cashNotes",
  title: "New Notes",
  type: "document",
  icon: sanityIcon(Banknote),
  orderings: [
    {
      title: "Denomination (high to low)",
      name: "denominationDesc",
      by: [{field: "denomination", direction: "desc"}],
    },
  ],
  fieldsets: [{name: "count", title: "How many", options: {columns: 3}}],
  fields: [
    defineField({
      name: "denomination",
      title: "Which note",
      type: "number",
      initialValue: () => 100,
      validation: (Rule) => Rule.required(),
      options: {
        layout: "radio",
        direction: "horizontal",
        list: NOTE_DENOMINATIONS.map((value) => ({
          title: `₹${value}`,
          value,
        })),
      },
    }),
    defineField({
      name: "bundles100",
      fieldset: "count",
      title: "Bundles of 100",
      type: "number",
      initialValue: 0,
      validation: (Rule) => Rule.required().min(0).integer(),
    }),
    defineField({
      name: "bundles50",
      fieldset: "count",
      title: "Bundles of 50",
      type: "number",
      initialValue: 0,
      validation: (Rule) => Rule.required().min(0).integer(),
    }),
    defineField({
      name: "looseNotes",
      fieldset: "count",
      title: "Loose notes",
      type: "number",
      initialValue: 0,
      validation: (Rule) =>
        Rule.required()
          .min(0)
          .integer()
          .max(MAX_LOOSE_NOTES)
          .error(
            `Loose notes must be 0–${MAX_LOOSE_NOTES}. Use a 50-note bundle for larger counts.`,
          ),
    }),
    defineField({
      name: "computedQuantity",
      title: "Total",
      type: "number",
      readOnly: true,
      components: {
        input: ComputedQuantityInput,
      },
    }),
    defineField({
      name: "lastCounted",
      title: "Last counted",
      type: "date",
      options: {dateFormat: "D MMM YYYY"},
      initialValue: () => todayInIndia(),
      components: {input: RecentDateInput},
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
      denomination: "denomination",
      bundles100: "bundles100",
      bundles50: "bundles50",
      bundles: "bundles",
      looseNotes: "looseNotes",
    },
    prepare: ({denomination, bundles100, bundles50, bundles, looseNotes}) => {
      const count100 = bundles100 ?? bundles ?? 0;
      const count50 = bundles50 ?? 0;
      const total = getNoteQuantity(count100, count50, looseNotes);
      const totalValue = denomination * total;

      return {
        title: `₹${denomination} notes, ${formatInr(totalValue)}`,
        subtitle: `${formatNumber(total)} notes: ${formatBundleBreakdown(count100, count50, looseNotes ?? 0)}`,
        media: sanityIcon(Banknote),
      };
    },
  },
});
