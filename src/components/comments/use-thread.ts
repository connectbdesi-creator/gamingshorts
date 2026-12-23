"use client";

import { useEffect, useState } from "react";
import { api, errorMessage, useSession } from "@/lib/community";
import { setCounts } from "@/lib/discussion";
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
        const live = data.comments.filter((c) => !c.pending);
        const reviews = live.filter((c) => c.stars !== null);
        setCounts(page, {
          comments: live.length - reviews.length,
          ratings: reviews.length,
          stars: reviews.reduce((sum, c) => sum + c.stars!, 0),
        });
      })
      .catch((e) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
  }, [page, version, memberId]);

  return { me, thread, error, reload: () => setVersion((v) => v + 1) };
}
