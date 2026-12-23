import { BriefcaseBusiness, Rocket, Star, Tag, Trophy, Wrench, type LucideIcon } from "lucide-react";
import { getCategory, type CategorySlug } from "@/lib/categories";
import { cn } from "@/lib/utils";
import type { Card } from "@/types/card";

const ICONS: Record<CategorySlug, LucideIcon> = {
  releases: Rocket,
  reviews: Star,
  patches: Wrench,
  industry: BriefcaseBusiness,
  esports: Trophy,
  deals: Tag,
};

const LINE = "color-mix(in srgb, var(--art) 22%, transparent)";
const PATTERNS: React.CSSProperties[] = [
  { backgroundImage: `repeating-linear-gradient(135deg, ${LINE} 0 2px, transparent 2px 18px)` },
  { backgroundImage: `radial-gradient(${LINE} 2px, transparent 2.5px)`, backgroundSize: "18px 18px" },
  {
    backgroundImage: `linear-gradient(${LINE} 1px, transparent 1px), linear-gradient(90deg, ${LINE} 1px, transparent 1px)`,
    backgroundSize: "28px 28px",
  },
  { backgroundImage: `repeating-radial-gradient(circle at 100% 0, ${LINE} 0 2px, transparent 2px 26px)` },
];

function hash(text: string): number {
  let value = 0;
  for (let i = 0; i < text.length; i++) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
}

/**
 * Our own artwork for a story, drawn in CSS from its category and game. Used
 * instead of publishers' photos, which we have no licence to show. The same
 * game always gets the same pattern. Decorative: the headline sits beside it.
 */
export function StoryArt({
  card,
  size = "md",
  className,
}: {
  card: Pick<Card, "id" | "category" | "game" | "game_label">;
  size?: "md" | "lg";
  className?: string;
}) {
  const category = getCategory(card.category);
  const Icon = ICONS[card.category];
  const title = card.game_label ?? category?.shortLabel ?? card.category;
  const large = size === "lg";
  // Sized by the artwork's own width, so narrow cards don't overflow.
  const titleSize =
    title.length > 24
      ? large ? "text-[clamp(1.25rem,5.5cqw,2.25rem)]" : "text-[clamp(0.8rem,6.5cqw,1.125rem)]"
      : large ? "text-[clamp(1.5rem,7.5cqw,3rem)]" : "text-[clamp(1rem,9cqw,1.5rem)]";

  return (
    <div
      aria-hidden
      className={cn("@container relative overflow-hidden", className)}
      style={
        {
          "--art": category?.colorVar,
          background: "linear-gradient(150deg, color-mix(in srgb, var(--art) 42%, #0b0b10), #0b0b10 78%)",
        } as React.CSSProperties
      }
    >
      <div className="absolute inset-0" style={PATTERNS[hash(card.game ?? card.id) % PATTERNS.length]} />
      <Icon
        className={cn("absolute -bottom-4 -right-3 opacity-25", large ? "size-44" : "size-28")}
        style={{ color: "var(--art)" }}
        strokeWidth={1.25}
      />
      <span
        className={cn(
          "absolute line-clamp-2 break-words font-black uppercase leading-[1.05] tracking-tight text-white",
          large ? "bottom-6 left-6 right-20" : "bottom-4 left-4 right-12",
          titleSize
        )}
      >
        {title}
      </span>
    </div>
  );
}
