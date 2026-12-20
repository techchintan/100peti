import {todayInIndia} from "@/lib/format";
import {parseEntryInput, parseSettledEntryInput} from "@/lib/records/entry-input";
import {
  deleteEntry,
  isSettledEntry,
  updateEntry,
  updateSettledEntry,
} from "@/lib/records/entry-store";
import {change, fieldErrors, readBody} from "@/lib/records/respond";

type Context = {params: Promise<{id: string}>};

export function PUT(request: Request, {params}: Context) {
  return change("edit entry", async () => {
    const {id} = await params;
    const body = await readBody(request);
    const today = todayInIndia();

    if (await isSettledEntry(id)) {
      const input = parseSettledEntryInput(body, today);
      if (!input.ok) return fieldErrors(input.errors);
      await updateSettledEntry(id, input.data);
      return;
    }
    const input = parseEntryInput(body, today);
    if (!input.ok) return fieldErrors(input.errors);
    await updateEntry(id, input.data);
  });
}

export function DELETE(_request: Request, {params}: Context) {
  return change("delete entry", async () => deleteEntry((await params).id));
}
