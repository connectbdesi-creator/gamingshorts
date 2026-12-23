import { ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** Up, score, down. An empty score reads "Vote", so a new page invites a first one. */
export function VoteButtons({
  score,
  myVote,
  disabled = false,
  emptyLabel = "0",
  onVote,
}: {
  score: number;
  myVote: -1 | 0 | 1;
  disabled?: boolean;
  emptyLabel?: string;
  onVote: (value: 1 | -1) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <VoteButton label="Upvote" active={myVote === 1} disabled={disabled} onClick={() => onVote(1)}>
        <ThumbsUp className="size-4" />
      </VoteButton>
      <span className="min-w-4 text-center text-sm font-bold tabular-nums text-foreground" aria-label={`Score ${score}`}>
        {score === 0 && myVote === 0 ? emptyLabel : score}
      </span>
      <VoteButton label="Downvote" active={myVote === -1} disabled={disabled} onClick={() => onVote(-1)}>
        <ThumbsDown className="size-4" />
      </VoteButton>
    </div>
  );
}

function VoteButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-chip transition-colors disabled:opacity-40",
        active ? "text-accent" : "text-foreground-subtle enabled:hover:text-accent"
      )}
    >
      {children}
    </button>
  );
}
