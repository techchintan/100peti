import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {getLastContentChange, type StoredNote} from "@/lib/notebook";
import {client} from "@/sanity/lib/client";

type NoteVersion = StoredNote & {_rev: string};

const isNoteId = (id: string) => /^(vault\.)?[A-Za-z0-9_-]{1,100}$/.test(id);

/** Ticks a note off, or puts it back. The note itself is never deleted or reworded here. */
export async function PUT(request: Request, {params}: {params: Promise<{id: string}>}) {
  if (!(await isLoggedIn())) return unauthorized();

  const {id} = await params;
  const body = (await request.json().catch(() => null)) as {done?: unknown} | null;
  if (typeof body?.done !== "boolean" || !isNoteId(id)) {
    return Response.json({error: "That change couldn't be read. Reload the page."}, {status: 400});
  }

  try {
    // Includes a half-finished Studio draft, so publishing it later keeps the tick.
    const versions = await client.fetch<NoteVersion[]>(
      `*[_type == "note" && _id in [$id, "drafts." + $id]]`,
      {id},
      {perspective: "raw", cache: "no-store"},
    );
    if (!versions.some((version) => version._id === id)) {
      return Response.json({error: "This note no longer exists. Reload the page."}, {status: 404});
    }

    const now = new Date().toISOString();
    const transaction = client.transaction();
    for (const version of versions) {
      transaction.patch(version._id, {
        // Only if nobody changed the note since it was read.
        ifRevisionID: version._rev,
        set: {
          isDone: body.done,
          statusChangedAt: now,
          contentEditedAt: getLastContentChange(version),
          ...(body.done && {doneAt: now}),
        },
        ...(!body.done && {unset: ["doneAt"]}),
      });
    }
    await transaction.commit();

    revalidatePath("/", "layout");
    return Response.json({ok: true});
  } catch (error) {
    console.error("Failed to update note:", error);
    return Response.json({error: "Sanity didn't save the change. Try again."}, {status: 502});
  }
}
