"use client";

import {Amount} from "@/components/finance/page-shell";
import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {Field} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {amountInWords, formatInr} from "@/lib/format";
import {toNumber} from "@/lib/parse";

/** A form in the side panel. A stray click outside doesn't throw away what's typed. */
export function RecordDialog({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        side="side"
        onInteractOutside={(event) => event.preventDefault()}
        // When no field asks for focus, the panel takes it. The first button would change the kind
        // of entry on a stray Enter.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function RecordForm({
  ref,
  title,
  description,
  submitLabel,
  saving,
  onSubmit,
  onCancel,
  secondary,
  children,
}: {
  ref: React.Ref<HTMLFormElement>;
  title: string;
  description?: string;
  submitLabel: string;
  saving: boolean;
  onSubmit: (data: Record<string, FormDataEntryValue>) => void;
  onCancel: () => void;
  secondary?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <form
      ref={ref}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? undefined : "sr-only"}>
          {description ?? title}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <fieldset disabled={saving} className="space-y-5">
          {children}
        </fieldset>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        {secondary}
        <Button type="submit" disabled={saving} aria-live="polite">
          {saving ? "Saving…" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** An amount that spells itself out, so a missing or extra zero is easy to spot. */
export function RupeeField({
  label,
  value,
  onChange,
  error,
  hint,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: React.ReactNode;
  autoFocus?: boolean;
}) {
  const amount = toNumber(value);
  return (
    <Field
      label={label}
      error={error}
      hint={
        amount != null && amount > 0 ? (
          <>
            <Amount>
              {formatInr(amount)}
              {amount >= 1000 ? `, ${amountInWords(amount)}` : ""}
            </Amount>
            {hint}
          </>
        ) : (
          hint
        )
      }
    >
      {(props) => (
        <Input
          {...props}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
