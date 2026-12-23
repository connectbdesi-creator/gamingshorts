import { cn } from "@/lib/utils";

/** A few choices side by side, one of them active. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-9 whitespace-nowrap rounded-chip px-3 text-sm font-semibold transition-colors",
            value === option.value ? "bg-accent text-accent-foreground" : "text-foreground-muted hover:bg-surface-hover"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
