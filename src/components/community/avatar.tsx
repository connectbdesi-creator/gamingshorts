import { cn } from "@/lib/utils";
import type { Member } from "@/types/community";

const COLORS = ["releases", "reviews", "patches", "industry", "esports", "leaks"];

const SIZES = { sm: "size-9 text-lg", md: "size-10 text-lg", lg: "size-20 text-4xl" };

/** A coloured initial, not the member's Google photo: that stays private. */
export function Avatar({ member, size = "md" }: { member: Pick<Member, "id" | "name">; size?: keyof typeof SIZES }) {
  return (
    <span
      aria-hidden
      className={cn(
        "headline flex shrink-0 items-center justify-center rounded-[0.375rem_0.375rem_0.875rem_0.375rem] uppercase text-white",
        SIZES[size]
      )}
      style={{ background: `var(--art-${COLORS[member.id % COLORS.length]})` }}
    >
      {Array.from(member.name)[0]}
    </span>
  );
}
