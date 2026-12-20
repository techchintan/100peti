"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";

import {SegmentedControl} from "@/components/finance/chart-shell";
import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {TOLA_STANDARDS, type GoldSettings} from "@/lib/finance/gold";
import {parseGoldRate} from "@/lib/finance/gold-input";
import {requestJson} from "@/lib/request";

export function RateDialog({settings}: {settings: GoldSettings}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="bg-card dark:bg-card h-10">
          {settings.ratePer10g ? "Update rate" : "Set rate"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <RateForm settings={settings} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function RateForm({settings, onSaved}: {settings: GoldSettings; onSaved: () => void}) {
  const router = useRouter();
  const [rate, setRate] = useState(settings.ratePer10g?.toString() ?? "");
  const [tolaStandard, setTolaStandard] = useState(settings.tolaStandard);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const input = parseGoldRate({ratePer10g: rate, tolaStandard});
    if (!input.ok) {
      setError(input.errors);
      return;
    }

    setSaving(true);
    const result = await requestJson("/api/gold/rate", "PUT", input.data);
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success("Gold rate saved");
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={save} noValidate className="flex min-h-0 flex-col">
      <DialogHeader>
        <DialogTitle>Gold rate</DialogTitle>
        <DialogDescription>
          Use the 24K price. Other purities are worked out from it.
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="gold-rate">24K price for 10 grams (₹)</Label>
          <Input
            id="gold-rate"
            inputMode="decimal"
            autoComplete="off"
            value={rate}
            onChange={(event) => {
              setRate(event.target.value);
              setError("");
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "gold-rate-error" : undefined}
          />
          {error ? (
            <p id="gold-rate-error" className="text-destructive text-sm font-medium">
              {error}
            </p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">1 tola equals</p>
          <SegmentedControl
            label="1 tola equals"
            value={tolaStandard}
            onChange={setTolaStandard}
            options={TOLA_STANDARDS.map(({value, label}) => ({value, label}))}
            className="w-fit"
          />
          <p className="text-muted-foreground text-sm">
            11.664 g is the traditional tola. Pick 10 g if your jeweller counts that way.
          </p>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost" type="button">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save rate"}
        </Button>
      </DialogFooter>
    </form>
  );
}
