"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {Button} from "@/components/ui/button";
import {requestJson} from "@/lib/request";

export function RecordReturnButton({
  id,
  amount,
  borrower,
}: {
  id: string;
  amount: string;
  borrower: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function recordReturn() {
    setSaving(true);
    const result = await requestJson("/api/transactions", "POST", {
      _id: id,
      action: "mark_returned",
    });
    setSaving(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Return recorded");
    router.refresh();
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={saving}>
          {saving ? "Recording…" : "Record return"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Record this return?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="amt">{amount}</span> from {borrower} goes back into your cash at home,
            dated today. It won&apos;t count as income, and the original won&apos;t count as an
            expense.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={recordReturn}>Record return</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
