import {Scale} from "lucide-react";
import {defineField, defineType} from "sanity";

import {TOLA_STANDARDS} from "@/lib/finance/gold";
import {sanityIcon} from "@/sanity/studio/icons";

export const goldSettings = defineType({
  name: "goldSettings",
  title: "Gold Rate",
  type: "document",
  icon: sanityIcon(Scale),
  fields: [
    defineField({
      name: "ratePer10g",
      title: "24K rate for 10 grams (INR)",
      type: "number",
      description: "Every item's value is worked out from this, its weight and its purity.",
      validation: (Rule) => Rule.required().positive(),
    }),
    defineField({
      name: "rateDate",
      title: "Rate date",
      type: "date",
    }),
    defineField({
      name: "tolaStandard",
      title: "1 tola equals",
      type: "string",
      initialValue: "traditional",
      options: {
        layout: "radio",
        list: TOLA_STANDARDS.map(({label, value}) => ({title: label, value})),
      },
    }),
  ],
  preview: {
    select: {rate: "ratePer10g", date: "rateDate"},
    prepare: ({rate, date}) => ({
      title: rate ? `₹${Number(rate).toLocaleString("en-IN")} for 10 g` : "Gold rate not set",
      subtitle: date,
    }),
  },
});
