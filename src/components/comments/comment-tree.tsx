import { CommentItem } from "@/components/comments/comment-item";
import type { Comment, Me } from "@/types/community";

/** The given comments, best first, each with its replies from `all`. */
export function CommentTree({
  comments,
  all,
  page,
  me,
  onChange,
}: {
  comments: Comment[];
  all: Comment[];
  page: string;
  me: Me | null;
  onChange: () => void;
}) {
  const replies = (id: number) => all.filter((c) => c.parentId === id).toReversed();
  const item = (c: Comment) => <CommentItem comment={c} page={page} me={me} onChange={onChange} />;

  return (
    <ul className="mt-6 divide-y divide-border border-y border-border">
      {comments.toSorted((a, b) => b.score - a.score || b.id - a.id).map((c) => (
        <li key={c.id} className="py-5">
          {item(c)}
          {replies(c.id).length > 0 && (
            <ul className="ml-5 mt-4 flex flex-col gap-4 border-l-2 border-border pl-4">
              {replies(c.id).map((r) => <li key={r.id}>{item(r)}</li>)}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
