import Link from "next/link";
import { Avatar } from "@/components/community/avatar";
import { MemberLink } from "@/components/community/member-link";
import { Stars } from "@/components/community/stars";
import { RelativeTime } from "@/components/format/relative-time";
import type { CommentPreview } from "@/types/community";

/** Comments shown away from their page, each linking back to it. */
export function CommentList({ comments, showAuthor = true }: { comments: CommentPreview[]; showAuthor?: boolean }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {comments.map((c) => (
        <li key={c.id} className="flex gap-3 py-4">
          {showAuthor && <Avatar member={c.author} />}
          <div className="min-w-0">
            <p className="text-xs text-foreground-subtle">
              {showAuthor && (
                <span className="mr-1 text-sm">
                  <MemberLink member={c.author} />
                </span>
              )}{" "}
              <RelativeTime dateStr={c.createdAt} />
            </p>
            {c.stars && <Stars value={c.stars} className="mt-1 block w-fit" />}
            <p className="mt-1 whitespace-pre-line break-words text-foreground">
              {c.spoiler && !c.body ? "Contains spoilers. Open the page to read it." : c.body}
            </p>
            <Link
              href={`${c.page}#${c.stars ? "reviews" : "comments"}`}
              prefetch={false}
              className="mt-1 inline-block text-sm font-semibold text-accent hover:text-accent-hover"
            >
              {c.pageTitle}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
