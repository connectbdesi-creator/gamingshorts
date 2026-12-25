import { BriefcaseBusiness, CalendarClock, Megaphone, Rocket, Star, Trophy, Wrench, type LucideIcon } from "lucide-react";
import { RemoteImage } from "@/components/media/remote-image";
import { getCategory, type CategorySlug } from "@/lib/categories";
import { largeImage, smallImage } from "@/lib/images";
import { cn } from "@/lib/utils";
import type { Card } from "@/types/card";

const ICONS: Record<CategorySlug, LucideIcon> = {
  upcoming: CalendarClock,
  leaks: Megaphone,
  releases: Rocket,
  reviews: Star,
  patches: Wrench,
  industry: BriefcaseBusiness,
  esports: Trophy,
};

const LINE = "rgb(255 255 255 / 0.13)";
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
 * A story's picture: its own credited picture, or the game's from RAWG, over
 * artwork of ours that shows only if the picture fails to load. News outlets'
 * photos are never used. Decorative beside a headline; `alt` describes it where it is the page's main picture.
 */
export function StoryArt({
  card,
  size = "md",
  alt = "",
  priority,
  className,
}: {
  card: Pick<Card, "id" | "category" | "game" | "game_label" | "game_image" | "image">;
  size?: "md" | "lg";
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const category = getCategory(card.category);
  const Icon = ICONS[card.category];
  const title = card.game_label ?? category?.shortLabel ?? card.category;
  const large = size === "lg";
  const original = card.image?.url ?? card.game_image;
  const picture = original && (large ? largeImage(original) : smallImage(original));
  // Sized by the artwork's own width, so narrow cards don't overflow.
  const titleSize =
    title.length > 24
      ? large ? "text-[clamp(1.25rem,5.5cqw,2.25rem)]" : "text-[clamp(0.8rem,6.5cqw,1.125rem)]"
      : large ? "text-[clamp(1.5rem,7.5cqw,3rem)]" : "text-[clamp(1rem,9cqw,1.5rem)]";

  return (
    <div
      aria-hidden={alt === "" || undefined}
      className={cn("@container relative overflow-hidden", className)}
      style={
        {
          "--art": `var(--art-${card.category})`,
          background: "linear-gradient(150deg, var(--art), color-mix(in srgb, var(--art) 45%, #12152b))",
        } as React.CSSProperties
      }
    >
      <div className="absolute inset-0" style={PATTERNS[hash(card.game ?? card.id) % PATTERNS.length]} />
      <Icon
        className={cn("absolute -bottom-4 -right-3 text-white opacity-20", large ? "size-44" : "size-28")}
        strokeWidth={1.25}
      />
      <span
        className={cn(
          "headline absolute hidden break-words uppercase text-white @[10rem]:line-clamp-2",
          large ? "bottom-6 left-6 right-20" : "bottom-4 left-4 right-12",
          titleSize
        )}
      >
        {title}
      </span>
      {picture && <RemoteImage src={picture} alt={alt} priority={priority} />}
    </div>
  );
}
