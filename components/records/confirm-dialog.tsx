"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {Button} from "@/components/ui/button";
import {requestJson} from "@/lib/request";

export type Confirmation = {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  keepLabel?: string;
  destructive?: boolean;
  url: string;
  method: "POST" | "DELETE";
  message: string;
};

/** Asks once, saying what will change, then does it. Stays open if it didn't work. */
export function ConfirmDialog({
  confirmation,
  onClose,
}: {
  confirmation: Confirmation | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [working, setWorking] = useState(false);
  // Keeps the words in place while the dialog fades out.
  const [last, setLast] = useState(confirmation);
  if (confirmation && confirmation !== last) setLast(confirmation);
  if (!last) return null;

  async function confirm() {
    if (!last || working) return;
    setWorking(true);
    const result = await requestJson(last.url, last.method);
    setWorking(false);
    if (!result.ok) {
      toast.error(result.error, {duration: 8000});
      return;
    }
    toast.success(last.message);
    onClose();
    router.refresh();
  }

  return (
    <AlertDialog open={confirmation !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{last.title}</AlertDialogTitle>
          <AlertDialogDescription>{last.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={working}>{last.keepLabel ?? "Cancel"}</AlertDialogCancel>
          <Button
            variant={last.destructive ? "destructive" : "default"}
            disabled={working}
            onClick={confirm}
          >
            {working ? "One moment…" : last.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
