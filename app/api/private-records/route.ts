import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {client} from "@/sanity/lib/client";
import {moveAllToPrivate} from "@/sanity/private/move-to-private";

export const maxDuration = 60;

/** Gives every personal record a private ID, so the public API no longer returns it. */
export async function POST() {
  if (!(await isLoggedIn())) return unauthorized();

  try {
    // The site and Studio ship different builds of the same client.
    const result = await moveAllToPrivate(client as never);
    revalidatePath("/", "layout");
    return Response.json(result);
  } catch (error) {
    console.error("Failed to make records private:", error);
    return Response.json(
      {
        error:
          "The move couldn't be confirmed. Reload Home to see what is still public. Records are never half-moved.",
      },
      {status: 502},
    );
  }
}
