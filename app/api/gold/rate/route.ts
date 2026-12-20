import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {parseGoldRate} from "@/lib/finance/gold-input";
import {saveGoldRate} from "@/lib/finance/gold-store";
import {todayInIndia} from "@/lib/format";

export async function PUT(request: Request) {
  if (!(await isLoggedIn())) return unauthorized();

  const input = parseGoldRate(await request.json().catch(() => null));
  if (!input.ok) return Response.json({error: input.errors}, {status: 400});

  try {
    await saveGoldRate(input.data, todayInIndia());
    revalidatePath("/", "layout");
    return Response.json({ok: true});
  } catch (error) {
    console.error("Failed to save gold rate:", error);
    return Response.json({error: "Sanity didn't save the rate. Try again."}, {status: 502});
  }
}
