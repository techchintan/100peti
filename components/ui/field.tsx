"use client";

import {useId} from "react";

import {Label} from "@/components/ui/label";
import {cn} from "@/lib/utils";

type ControlProps = {id: string; "aria-invalid": boolean; "aria-describedby"?: string};

export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  className?: string;
  children: (props: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} className="text-destructive text-sm font-medium">
          {error}
        </p>
      ) : hint ? (
        <div id={noteId} className="text-muted-foreground text-sm">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export function Textarea({className, ...props}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 aria-invalid:border-destructive w-full rounded-md border bg-transparent px-3 py-2 outline-none focus-visible:ring-[3px]",
        className,
      )}
      {...props}
    />
  );
}
