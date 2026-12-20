import {randomUUID} from "node:crypto";
import {NextRequest, NextResponse} from "next/server";
import {revalidatePath} from "next/cache";

import {isLoggedIn, unauthorized} from "@/lib/auth";
import {buildReturnedIncomeDescription} from "@/lib/finance/portfolio";
import {todayInIndia} from "@/lib/format";
import {client} from "@/sanity/lib/client";
import {PRIVATE_PREFIX} from "@/sanity/private/private-ids";

type MarkReturnedBody = {
  _id: string;
  action: "mark_returned";
};

function isMarkReturnedBody(body: unknown): body is MarkReturnedBody {
  return (
    typeof body === "object" &&
    body !== null &&
    "action" in body &&
    body.action === "mark_returned" &&
    "_id" in body &&
    typeof body._id === "string"
  );
}

export async function POST(request: NextRequest) {
  if (!(await isLoggedIn())) return unauthorized();

  try {
    const body = await request.json();

    if (!isMarkReturnedBody(body)) {
      return NextResponse.json({error: "Invalid request"}, {status: 400});
    }

    const existing = await client.fetch<{
      _id: string;
      transactionType?: string;
      transactionAmount?: number;
      isBorrow?: boolean;
      transactionDescription?: string;
      borrower?: {_id: string; name?: string | null} | null;
    } | null>(
      `*[_id == $id][0]{
        _id,
        transactionType,
        transactionAmount,
        isBorrow,
        transactionDescription,
        "borrower": borrower->{_id, name}
      }`,
      {id: body._id},
    );

    if (!existing) {
      return NextResponse.json({error: "Transaction not found"}, {status: 404});
    }

    if (existing.transactionType !== "expense" || !existing.isBorrow) {
      return NextResponse.json(
        {error: "Only active lent-money entries can be marked returned"},
        {status: 400},
      );
    }

    if (!existing.transactionAmount || existing.transactionAmount <= 0) {
      return NextResponse.json({error: "Invalid transaction amount"}, {status: 400});
    }

    const borrowerName = existing.borrower?.name?.trim() || "Unknown";
    const returnedDate = todayInIndia();

    // Both writes succeed or neither does, so cash can't be counted twice.
    await client
      .transaction()
      .create({
        _id: `${PRIVATE_PREFIX}${randomUUID()}`,
        _type: "transactions",
        transactionType: "income",
        transactionAmount: existing.transactionAmount,
        transactionDate: returnedDate,
        transactionDescription: buildReturnedIncomeDescription(
          borrowerName,
          existing.transactionDescription,
        ),
        isBorrow: false,
        // Keeps who paid it back, since the original entry lets go of the borrower.
        ...(existing.borrower && {
          sender: {_type: "reference", _ref: existing.borrower._id},
        }),
      })
      .patch(body._id, {set: {isBorrow: false}, unset: ["borrower"]})
      .commit();

    revalidatePath("/");
    revalidatePath("/cash/rokda");

    return NextResponse.json({ok: true});
  } catch (error) {
    console.error("Failed to record returned cash:", error);
    return NextResponse.json({error: "Failed to record returned cash"}, {status: 500});
  }
}
