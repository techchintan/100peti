import Link from "next/link";

import {cn} from "@/lib/utils";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="page-title">{title}</h1>
        {description ? (
          <p className="text-muted-foreground mt-1 max-w-[60ch]">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex shrink-0 flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

const figureTones = {
  default: "",
  in: "text-in",
  out: "text-out",
  lent: "text-lent",
};

export type FigureTone = keyof typeof figureTones;

/** Related totals on one ruled strip, read left to right like a ledger header. */
export function FigureStrip({children}: {children: React.ReactNode}) {
  return (
    <dl className="panel mb-6 grid grid-cols-2 overflow-hidden sm:mb-8 lg:flex lg:divide-x [&>*]:lg:flex-1">
      {children}
    </dl>
  );
}

export function Figure({
  label,
  hint,
  tone = "default",
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  tone?: FigureTone;
  children: React.ReactNode;
}) {
  return (
    <div className="border-border -mt-px -ml-px border-t border-l px-4 py-4 sm:px-5 lg:m-0 lg:border-y-0 lg:border-r-0 lg:first:border-l-0">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd>
        <span className={cn("block text-xl font-semibold sm:text-2xl", figureTones[tone])}>
          {children}
        </span>
        {hint ? <span className="text-muted-foreground block text-sm">{hint}</span> : null}
      </dd>
    </div>
  );
}

export function Amount({className, ...props}: React.ComponentProps<"span">) {
  return <span className={cn("amt", className)} {...props} />;
}

export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-muted-foreground mt-1 max-w-[46ch]">{description}</p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

export function StudioLink({href, children}: {href: string; children: React.ReactNode}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="bg-card hover:bg-secondary inline-flex h-10 items-center rounded-md border px-4 font-medium transition-colors"
    >
      {children}
    </Link>
  );
}
