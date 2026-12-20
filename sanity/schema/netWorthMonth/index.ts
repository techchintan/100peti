import {ChartSpline} from "lucide-react";
import {defineField, defineType} from "sanity";

import {formatMonth} from "@/lib/finance/net-worth-history";
import {formatInr} from "@/lib/format";
import {sanityIcon} from "@/sanity/studio/icons";

const amount = (name: string, title: string) => defineField({name, title, type: "number"});

/** One record a month, kept up to date by the website. */
export const netWorthMonth = defineType({
  name: "netWorthMonth",
  title: "Net worth history",
  type: "document",
  icon: sanityIcon(ChartSpline),
  readOnly: true,
  fields: [
    defineField({name: "month", title: "Month", type: "string", description: "Like 2026-12"}),
    amount("total", "Net worth"),
    amount("cash", "Cash at home"),
    amount("notes", "New notes"),
    amount("trading", "Trading"),
    amount("gold", "Gold"),
    amount("lent", "Lent out"),
  ],
  preview: {
    select: {month: "month", total: "total"},
    prepare: ({month, total}) => ({
      title: month ? formatMonth(month, "long") : "Month",
      subtitle: total == null ? undefined : formatInr(total),
    }),
  },
});
