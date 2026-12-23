"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useFollowedGames } from "@/lib/followed-games";
import { alertSettings } from "@/lib/push";

/** For readers who follow a game but get no alerts about it. */
export function AlertsLink() {
  const settings = useSyncExternalStore(alertSettings.subscribe, alertSettings.read, alertSettings.readEmpty);
  const { games } = useFollowedGames();
  if (games.length === 0 || settings?.games) return null;
  return (
    <Link href="/app" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">
      <Bell className="size-4" />
      Get alerts for your games
    </Link>
  );
}
