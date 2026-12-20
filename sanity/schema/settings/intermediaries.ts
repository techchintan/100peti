import {defineField, defineType} from "sanity";

import {StudioIcons} from "@/sanity/studio/icons";

export const intermediaries = defineType({
  title: "Person",
  name: "intermediaries",
  type: "document",
  icon: StudioIcons.people,
  fieldsets: [
    {
      name: "bank",
      title: "Bank account",
      options: {columns: 2, collapsible: true, collapsed: true},
    },
  ],
  orderings: [
    {
      title: "Name A–Z",
      name: "nameAsc",
      by: [{field: "name", direction: "asc"}],
    },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "relationship",
      title: "Relationship",
      type: "string",
      description: "Like brother, friend or business partner.",
    }),
    defineField({
      name: "mobileNumber",
      title: "Mobile number",
      type: "string",
    }),
    defineField({
      name: "bankName",
      title: "Bank",
      fieldset: "bank",
      type: "string",
    }),
    defineField({
      name: "accountNumber",
      title: "Account number",
      fieldset: "bank",
      type: "string",
      validation: (Rule) => Rule.regex(/^\d*$/, {name: "digits only"}).warning(),
    }),
    defineField({
      name: "ifscCode",
      title: "IFSC code",
      fieldset: "bank",
      type: "string",
    }),
    defineField({
      name: "swiftCode",
      title: "SWIFT code",
      fieldset: "bank",
      type: "string",
    }),
    defineField({
      name: "bankLocation",
      title: "Branch",
      fieldset: "bank",
      type: "string",
    }),
  ],
  preview: {
    select: {
      name: "name",
      relationship: "relationship",
      mobileNumber: "mobileNumber",
      bankName: "bankName",
    },
    prepare: ({name, relationship, mobileNumber, bankName}) => ({
      title: name || "Unnamed person",
      subtitle: [relationship, mobileNumber, bankName].filter(Boolean).join(", ") || "No details",
      media: StudioIcons.people,
    }),
  },
});
