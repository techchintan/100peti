import {defineField, defineType} from "sanity";

import {StudioIcons} from "@/sanity/studio/icons";

export const settings = defineType({
  title: "Site Settings",
  name: "settings",
  type: "document",
  icon: StudioIcons.settings,
  fields: [
    defineField({
      name: "brand",
      title: "Brand",
      type: "object",
      fields: [
        defineField({
          name: "name",
          title: "Family name",
          type: "string",
          description: "Shown under the logo on the website.",
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),
    defineField({
      name: "header",
      title: "Header Navigation",
      // The website draws its own menu now. Kept so the saved links stay readable.
      hidden: true,
      type: "object",
      fields: [
        defineField({
          name: "headerLinks",
          title: "Header Links",
          type: "array",
          of: [
            defineField({
              name: "headerLink",
              title: "Header Link",
              type: "object",
              fields: [
                defineField({
                  name: "label",
                  title: "Label",
                  type: "string",
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: "link",
                  title: "Link",
                  type: "string",
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: "submenu",
                  title: "Submenu",
                  type: "array",
                  of: [
                    defineField({
                      name: "submenuItem",
                      title: "Submenu Item",
                      type: "object",
                      fields: [
                        defineField({
                          name: "label",
                          title: "Label",
                          type: "string",
                          validation: (Rule) => Rule.required(),
                        }),
                        defineField({
                          name: "link",
                          title: "Link",
                          type: "string",
                          validation: (Rule) => Rule.required(),
                        }),
                      ],
                      preview: {
                        select: {title: "label", subtitle: "link"},
                      },
                    }),
                  ],
                }),
              ],
              preview: {
                select: {title: "label", subtitle: "link"},
              },
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {title: "brand.name"},
    prepare: ({title}) => ({
      title: title || "Site Settings",
      subtitle: "Name on the website",
      media: StudioIcons.settings,
    }),
  },
});
