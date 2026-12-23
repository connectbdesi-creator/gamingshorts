"use client";

import { useEffect, useState } from "react";
import { api, errorMessage, useSession } from "@/lib/community";
import { setCommentCount } from "@/lib/discussion";
import type { Comment, Member } from "@/types/community";

interface Thread {
  comments: Comment[];
  tippedBy: Member | null;
}

/** Loads the comments and player reviews of a story or game. */
export function useThread(page: string) {
  const { me } = useSession();
  const [thread, setThread] = useState<Thread | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const memberId = me?.id;

  useEffect(() => {
    let current = true;
    api<Thread>(`/comments?page=${encodeURIComponent(page)}`)
      .then((data) => {
        if (!current) return;
        setThread(data);
        setCommentCount(page, data.comments.filter((c) => !c.pending).length);
      })
      .catch((e) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
  }, [page, version, memberId]);

  return { me, thread, error, reload: () => setVersion((v) => v + 1) };
}
