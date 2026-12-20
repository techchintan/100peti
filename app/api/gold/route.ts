import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {parseGoldInput} from "@/lib/finance/gold-input";
import {createGoldItem} from "@/lib/finance/gold-store";
import {todayInIndia} from "@/lib/format";

export async function POST(request: Request) {
  if (!(await isLoggedIn())) return unauthorized();

  const input = parseGoldInput(await request.json().catch(() => null), todayInIndia());
  if (!input.ok) {
    return Response.json({error: "Check the marked fields", fields: input.errors}, {status: 400});
  }

  try {
    const id = await createGoldItem(input.data);
    revalidatePath("/", "layout");
    return Response.json({id}, {status: 201});
  } catch (error) {
    console.error("Failed to create gold item:", error);
    return Response.json({error: "Sanity didn't save this item. Try again."}, {status: 502});
  }
}
