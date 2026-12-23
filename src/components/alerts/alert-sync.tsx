"use client";

import { useEffect } from "react";
import { useSession } from "@/lib/community";
import { useFollowedGames } from "@/lib/followed-games";
import { syncAlerts } from "@/lib/push";

/** Keeps this browser's alerts in step with the games its reader follows. Shows nothing. */
export function AlertSync() {
  const { me } = useSession({ onlyIfReturning: true });
  const { games } = useFollowedGames();
  const signedIn = me !== null;

  useEffect(() => {
    // Tried again on the next page.
    syncAlerts(games, signedIn).catch(() => {});
  }, [games, signedIn]);

  return null;
}
