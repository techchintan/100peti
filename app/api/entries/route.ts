import {todayInIndia} from "@/lib/format";
import {asObject} from "@/lib/parse";
import {newPrivateId} from "@/lib/records/documents";
import {parseEntryInput} from "@/lib/records/entry-input";
import {createEntry} from "@/lib/records/entry-store";
import {change, fieldErrors, readBody} from "@/lib/records/respond";

export function POST(request: Request) {
  return change("add entry", async () => {
    const body = await readBody(request);
    const id = newPrivateId(asObject(body).key);
    if (!id) return Response.json({error: "Reload the page and try again."}, {status: 400});

    const input = parseEntryInput(body, todayInIndia());
    if (!input.ok) return fieldErrors(input.errors);
    await createEntry(id, input.data);
    return Response.json({id}, {status: 201});
  });
}
