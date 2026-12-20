import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {getStoredInvoice, removeInvoice} from "@/lib/finance/gold-store";
import {decryptFile} from "@/lib/invoice-vault";

type Context = {params: Promise<{id: string; key: string}>};

const isInvoiceKey = (key: string) => /^[A-Za-z0-9]{1,40}$/.test(key);
const notFound = () => Response.json({error: "This invoice no longer exists"}, {status: 404});

export async function GET(_request: Request, {params}: Context) {
  if (!(await isLoggedIn())) return unauthorized();

  const {id, key} = await params;
  if (!isInvoiceKey(key)) return notFound();

  try {
    const invoice = await getStoredInvoice(id, key);
    if (!invoice?.url) return notFound();

    const stored = await fetch(invoice.url, {cache: "no-store"});
    if (!stored.ok) throw new Error(`Sanity returned ${stored.status} for the file`);
    const plain = decryptFile(Buffer.from(await stored.arrayBuffer()), invoice.fileKey);

    return new Response(new Uint8Array(plain), {
      headers: {
        "Content-Type": invoice.contentType,
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(invoice.name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to open invoice:", error);
    return Response.json({error: "This invoice couldn't be opened. Try again."}, {status: 502});
  }
}

export async function DELETE(_request: Request, {params}: Context) {
  if (!(await isLoggedIn())) return unauthorized();

  const {id, key} = await params;
  if (!isInvoiceKey(key)) return notFound();

  try {
    const invoice = await getStoredInvoice(id, key);
    if (!invoice) return notFound();
    await removeInvoice(id, key, invoice.assetId);
    revalidatePath("/gold-wealth");
    return Response.json({key});
  } catch (error) {
    console.error("Failed to remove invoice:", error);
    return Response.json({error: "Sanity didn't remove this file. Try again."}, {status: 502});
  }
}
