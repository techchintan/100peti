import {todayInIndia} from "@/lib/format";
import {asObject} from "@/lib/parse";
import {
  getVersions,
  isAlreadySaved,
  newPrivateId,
  patchVersions,
  splitEmpty,
} from "@/lib/records/documents";
import {RECORD_TYPES} from "@/lib/records/record-types";
import {change, fieldErrors, readBody} from "@/lib/records/respond";
import {client} from "@/sanity/lib/client";

export function POST(request: Request, {params}: {params: Promise<{type: string}>}) {
  return change("add record", async () => {
    const {type} = await params;
    const record = Object.hasOwn(RECORD_TYPES, type) ? RECORD_TYPES[type] : null;
    if (!record) return Response.json({error: "Nothing to add here."}, {status: 404});

    const body = await readBody(request);
    const _id = newPrivateId(asObject(body).key);
    if (!_id) return Response.json({error: "Reload the page and try again."}, {status: 400});

    const input = record.parse(body, todayInIndia());
    if (!input.ok) return fieldErrors(input.errors);
    const clash = await record.findClash?.(input.data, _id);
    if (clash) return fieldErrors(clash);

    const _type = record.documentType;
    try {
      await client.create({_id, _type, ...splitEmpty(input.data).set});
    } catch (error) {
      // The first try did save, and only its answer got lost. Keep anything changed since.
      const saved = isAlreadySaved(error) ? await getVersions(_type, _id) : null;
      if (!saved) throw error;
      const transaction = client.transaction();
      patchVersions(transaction, saved.all, input.data);
      await transaction.commit();
    }
    return Response.json({id: _id}, {status: 201});
  });
}
