"use client";

import type {LucideIcon} from "lucide-react";
import {Ellipsis} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type RowAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
};

export function RowMenu({label, actions}: {label: string; actions: RowAction[]}) {
  return (
    // Not modal: a modal menu leaves the page unclickable when it opens a dialog.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Actions for ${label}`}
        className="text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-ring data-[state=open]:bg-secondary -my-1.5 -mr-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-md outline-none focus-visible:ring-2"
      >
        <Ellipsis className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {actions.map(({label: action, icon: Icon, onSelect, destructive}) => (
          <DropdownMenuItem
            key={action}
            onSelect={onSelect}
            variant={destructive ? "destructive" : "default"}
            className="py-2.5"
          >
            <Icon className="size-4.5" strokeWidth={1.75} />
            {action}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
