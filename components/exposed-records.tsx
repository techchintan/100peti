"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {ShieldAlert} from "lucide-react";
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
import type {MoveResult} from "@/sanity/private/move-to-private";

/** Only shows while the public can read something it shouldn't. */
export function ExposedRecords({count}: {count: number}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const records = count === 1 ? "1 record" : `${count} records`;

  async function makePrivate() {
    setBusy(true);
    const result = await requestJson<MoveResult>("/api/private-records", "POST");
    setBusy(false);

    if (!result.ok) {
      toast.error(result.error, {duration: 15_000});
      return;
    }
    const {moved, different, changed, stillExposed} = result.data;
    if (different > 0 || changed.length > 0 || stillExposed > 0) {
      toast.error(`${moved} moved, but the check found a difference`, {
        description: `Different records: ${different}. Changed totals: ${changed.join(", ") || "none"}. Still public: ${stillExposed}.`,
        duration: 60_000,
      });
    } else {
      toast.success(`${moved} records are now private`, {
        description: "Every field and total matches what you had.",
        duration: 15_000,
      });
    }
    router.refresh();
  }

  return (
    <section className="border-out/40 bg-card flex flex-col gap-4 rounded-xl border-2 p-5 sm:flex-row sm:items-center">
      <ShieldAlert className="text-out size-7 shrink-0" strokeWidth={1.75} aria-hidden />
      <div className="flex-1">
        <h2 className="text-lg font-semibold">Anyone can read {records}</h2>
        <p className="text-muted-foreground max-w-[60ch]">
          They can be fetched from Sanity without signing in. Making them private changes only their
          IDs.
        </p>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button className="h-10" disabled={busy}>
            {busy ? "Making private…" : "Make private"}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {records} private?</AlertDialogTitle>
            <AlertDialogDescription>
              A hidden backup is saved first. Then every record moves to a private ID, or none do,
              and each field is compared with the original.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={makePrivate}>Make private</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
