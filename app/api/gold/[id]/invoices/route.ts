import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {addInvoice, countInvoices, goldItemExists} from "@/lib/finance/gold-store";
import {MAX_INVOICE_BYTES, MAX_INVOICES_PER_ITEM} from "@/lib/finance/invoice-limits";
import {detectInvoiceType, encryptFile} from "@/lib/invoice-vault";

const problem = (error: string, status: number) => Response.json({error}, {status});

export async function POST(request: Request, {params}: {params: Promise<{id: string}>}) {
  if (!(await isLoggedIn())) return unauthorized();

  const {id} = await params;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!(file instanceof File) || file.size === 0) return problem("Choose a file to upload", 400);
  if (file.size > MAX_INVOICE_BYTES) return problem("This file is over 4 MB", 413);

  const plain = Buffer.from(await file.arrayBuffer());
  const contentType = detectInvoiceType(plain);
  if (!contentType) return problem("Use a PDF, JPG, PNG or WebP file", 415);

  try {
    if (!(await goldItemExists(id))) {
      return problem("This item no longer exists. Reload the page.", 404);
    }
    if ((await countInvoices(id)) >= MAX_INVOICES_PER_ITEM) {
      return problem(`An item can have up to ${MAX_INVOICES_PER_ITEM} invoices`, 409);
    }

    const {data, key} = encryptFile(plain);
    const invoiceKey = await addInvoice(id, {
      name: file.name.slice(0, 160) || "Invoice",
      contentType,
      size: file.size,
      data,
      fileKey: key,
    });
    revalidatePath("/gold-wealth");
    return Response.json({key: invoiceKey}, {status: 201});
  } catch (error) {
    console.error("Failed to upload invoice:", error);
    return problem("Sanity didn't save this file. Try again.", 502);
  }
}
