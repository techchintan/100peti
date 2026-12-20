import {todayInIndia} from "@/lib/format";
import {deleteVersions, getVersions, patchVersions} from "@/lib/records/documents";
import {RECORD_TYPES} from "@/lib/records/record-types";
import {change, fieldErrors, readBody} from "@/lib/records/respond";
import {client} from "@/sanity/lib/client";

type Context = {params: Promise<{type: string; id: string}>};

async function find({params}: Context) {
  const {type, id} = await params;
  const record = Object.hasOwn(RECORD_TYPES, type) ? RECORD_TYPES[type] : null;
  const versions = record && (await getVersions(record.documentType, id));
  return record && versions ? {id, record, versions} : null;
}

const notFound = () =>
  Response.json({error: "This no longer exists. Reload the page."}, {status: 404});

export function PUT(request: Request, context: Context) {
  return change("edit record", async () => {
    const found = await find(context);
    if (!found) return notFound();
    const {id, record, versions} = found;

    const input = record.parse(await readBody(request), todayInIndia());
    if (!input.ok) return fieldErrors(input.errors);
    const clash = await record.findClash?.(input.data, id);
    if (clash) return fieldErrors(clash);

    const replaced = Object.fromEntries((record.replaces ?? []).map((field) => [field, null]));
    const transaction = client.transaction();
    patchVersions(transaction, versions.all, {...input.data, ...replaced});
    await transaction.commit();
  });
}

export function DELETE(_request: Request, context: Context) {
  return change("delete record", async () => {
    const found = await find(context);
    if (!found) return notFound();

    const use = await found.record.findUse?.(found.id);
    if (use) return Response.json({error: use}, {status: 409});

    const transaction = client.transaction();
    deleteVersions(transaction, found.id);
    await transaction.commit();
  });
}
