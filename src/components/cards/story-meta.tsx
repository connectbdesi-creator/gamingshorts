import { RelativeTime } from "@/components/format/relative-time";
import { getCategory } from "@/lib/categories";
import { formatSourceNames } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Card } from "@/types/card";

/** "Reviews  Push Square, 5h ago" */
export function StoryMeta({ card, className }: { card: Card; className?: string }) {
  const category = getCategory(card.category);
  return (
    <span className={cn("block text-xs text-foreground-subtle", className)}>
      <span className="mr-2 font-bold" style={{ color: category?.colorVar }}>
        {category?.shortLabel ?? card.category}
        {card.category === "leaks" && " (unconfirmed)"}
      </span>
      {formatSourceNames(card.sources)}, <RelativeTime dateStr={card.published_at} />
    </span>
  );
}
