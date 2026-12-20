import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {parseGoldInput} from "@/lib/finance/gold-input";
import {deleteGoldItem, goldItemExists, updateGoldItem} from "@/lib/finance/gold-store";
import {todayInIndia} from "@/lib/format";

type Context = {params: Promise<{id: string}>};

const notFound = () =>
  Response.json({error: "This item no longer exists. Reload the page."}, {status: 404});

export async function PUT(request: Request, {params}: Context) {
  if (!(await isLoggedIn())) return unauthorized();

  const {id} = await params;
  const input = parseGoldInput(await request.json().catch(() => null), todayInIndia());
  if (!input.ok) {
    return Response.json({error: "Check the marked fields", fields: input.errors}, {status: 400});
  }

  try {
    if (!(await goldItemExists(id))) return notFound();
    await updateGoldItem(id, input.data);
    revalidatePath("/", "layout");
    return Response.json({id});
  } catch (error) {
    console.error("Failed to update gold item:", error);
    return Response.json({error: "Sanity didn't save the changes. Try again."}, {status: 502});
  }
}

export async function DELETE(_request: Request, {params}: Context) {
  if (!(await isLoggedIn())) return unauthorized();

  const {id} = await params;
  try {
    if (!(await goldItemExists(id))) return notFound();
    await deleteGoldItem(id);
    revalidatePath("/", "layout");
    return Response.json({id});
  } catch (error) {
    console.error("Failed to delete gold item:", error);
    return Response.json({error: "Sanity didn't delete this item. Try again."}, {status: 502});
  }
}
