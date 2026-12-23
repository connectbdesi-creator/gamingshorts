import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const FIVE = [1, 2, 3, 4, 5];

/** A rating out of 5, filled to the exact fraction. */
export function Stars({ value, className }: { value: number; className?: string }) {
  const row = (filled: boolean) => (
    <span className="flex">
      {FIVE.map((n) => <Star key={n} className={cn("size-4 shrink-0", filled && "fill-current")} strokeWidth={1.75} />)}
    </span>
  );
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={cn("relative inline-block text-accent", className)}>
      {row(false)}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>{row(true)}</span>
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">Your rating</legend>
      <div className="-ml-2 flex">
        {FIVE.map((n) => (
          <label key={n} className="cursor-pointer rounded-chip p-2 text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent">
            <input type="radio" name="stars" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
            <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
            <Star aria-hidden className={cn("size-7", n <= value && "fill-current")} strokeWidth={1.75} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
