import {NotebookPen} from "lucide-react";
import {defineField, defineType} from "sanity";

import {formatInr} from "@/lib/format";
import {sanityIcon} from "@/sanity/studio/icons";
import {RupeeInput} from "@/sanity/studio/inputs";

export const note = defineType({
  name: "note",
  title: "Note",
  type: "document",
  icon: sanityIcon(NotebookPen),
  orderings: [
    {title: "Newest first", name: "createdDesc", by: [{field: "_createdAt", direction: "desc"}]},
  ],
  fields: [
    defineField({
      name: "title",
      title: "Note",
      type: "string",
      description: 'What you need to remember, like "Return money to my sister".',
      validation: (Rule) => Rule.required().max(160),
    }),
    defineField({
      name: "details",
      title: "Details",
      type: "text",
      rows: 4,
    }),
    defineField({
      name: "amount",
      title: "Amount",
      type: "number",
      components: {input: RupeeInput},
      description:
        "Optional, just to remember. It never changes your cash, lent money or net worth.",
      validation: (Rule) => Rule.positive().precision(0),
    }),
    defineField({
      name: "isDone",
      title: "Done",
      type: "boolean",
      description: "You can tick this on the website too.",
      initialValue: false,
    }),
    // Kept by the website, so ticking a note off doesn't look like an edit.
    defineField({name: "doneAt", title: "Done on", type: "datetime", hidden: true}),
    defineField({name: "statusChangedAt", type: "datetime", hidden: true}),
    defineField({name: "contentEditedAt", type: "datetime", hidden: true}),
  ],
  preview: {
    select: {title: "title", isDone: "isDone", amount: "amount"},
    prepare: ({title, isDone, amount}) => ({
      title: title || "Untitled note",
      subtitle: [isDone ? "Done" : "Open", amount ? formatInr(amount) : null]
        .filter(Boolean)
        .join(", "),
      media: sanityIcon(NotebookPen),
    }),
  },
});
