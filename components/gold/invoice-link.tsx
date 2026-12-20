import {FileText, Image as ImageIcon} from "lucide-react";

import type {GoldInvoice} from "@/lib/finance/gold";

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function InvoiceLink({itemId, invoice}: {itemId: string; invoice: GoldInvoice}) {
  const Icon = invoice.contentType === "application/pdf" ? FileText : ImageIcon;

  return (
    <a
      href={`/api/gold/${itemId}/invoices/${invoice.key}`}
      target="_blank"
      rel="noreferrer"
      className="hover:bg-secondary/60 flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5"
    >
      <Icon className="text-muted-foreground size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0">
        <span className="block truncate font-medium">{invoice.name}</span>
        <span className="text-muted-foreground block text-sm">{formatBytes(invoice.size)}</span>
      </span>
    </a>
  );
}
