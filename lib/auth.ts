import "server-only";

import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {getIronSession} from "iron-session";

import {sessionOptions, type SessionData} from "@/lib/session";

export async function isLoggedIn() {
  const session = await getIronSession<SessionData>(await cookies(), sessionOptions);
  return Boolean(session.isLoggedIn);
}

/** Second lock behind proxy.ts: no page data is fetched without a session. */
export async function requireSession() {
  if (!(await isLoggedIn())) redirect("/login");
}

export function unauthorized() {
  return Response.json({error: "Your session has ended. Sign in again."}, {status: 401});
}
