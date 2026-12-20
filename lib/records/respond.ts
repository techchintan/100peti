import "server-only";

import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";

import {EntryProblem} from "./entry-store";

export function fieldErrors(fields: Partial<Record<string, string>>) {
  return Response.json({error: "Check the marked fields", fields}, {status: 400});
}

export const readBody = (request: Request) => request.json().catch(() => null) as Promise<unknown>;

/** Checks the session, runs a change, and answers in words a person can act on. */
export async function change(action: string, run: () => Promise<Response | void>) {
  if (!(await isLoggedIn())) return unauthorized();
  try {
    const response = await run();
    if (response && !response.ok) return response;
    revalidatePath("/", "layout");
    return response ?? Response.json({ok: true});
  } catch (error) {
    if (error instanceof EntryProblem) {
      return Response.json({error: error.message}, {status: error.status});
    }
    console.error(`Failed to ${action}:`, error);
    const changedMeanwhile = (error as {statusCode?: number} | null)?.statusCode === 409;
    return Response.json(
      {
        error: changedMeanwhile
          ? "This changed somewhere else meanwhile. Reload the page and try again."
          : "Sanity didn't save this. Try again.",
      },
      {status: changedMeanwhile ? 409 : 502},
    );
  }
}
