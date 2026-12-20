import {cn} from "@/lib/utils";

export function EmptyChart({message}: {message: string}) {
  return <p className="text-muted-foreground py-12 text-center">{message}</p>;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: {value: T; label: string}[];
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("bg-secondary flex max-w-full overflow-x-auto rounded-md p-1", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "focus-visible:ring-ring cursor-pointer rounded-[5px] px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2",
            value === option.value
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
