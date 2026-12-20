import {createHash, timingSafeEqual} from "node:crypto";
import {cookies} from "next/headers";
import {getIronSession} from "iron-session";

import {sessionOptions, type SessionData} from "@/lib/session";

/** Compares in constant time, so response timing says nothing about how close a guess was. */
function matches(given: unknown, expected: string | undefined) {
  if (typeof given !== "string" || !expected) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given.trim()), digest(expected));
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const emailOk = matches(body?.email, process.env.STATIC_EMAIL);
  const passwordOk = matches(body?.password, process.env.STATIC_PASSWORD);

  if (!emailOk || !passwordOk) return new Response("Unauthorized", {status: 401});

  const session = await getIronSession<SessionData>(await cookies(), sessionOptions);
  session.isLoggedIn = true;
  await session.save();
  return new Response("OK");
}
