import {recordReturn, undoReturn} from "@/lib/records/entry-store";
import {change} from "@/lib/records/respond";

type Context = {params: Promise<{id: string}>};

/** The money came back. */
export function POST(_request: Request, {params}: Context) {
  return change("record return", async () => recordReturn((await params).id));
}

/** It didn't after all. */
export function DELETE(_request: Request, {params}: Context) {
  return change("undo return", async () => undoReturn((await params).id));
}
