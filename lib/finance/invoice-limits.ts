/** Vercel rejects request bodies over 4.5 MB, so one file has to stay under this. */
export const MAX_INVOICE_BYTES = 4 * 1024 * 1024;
export const MAX_INVOICES_PER_ITEM = 20;
export const INVOICE_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
