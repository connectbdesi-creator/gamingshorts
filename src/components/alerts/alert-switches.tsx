"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { errorMessage } from "@/lib/community";
import { useFollowedGames } from "@/lib/followed-games";
import { useInstallState } from "@/lib/install";
import { alertSettings, canPush, changeAlerts } from "@/lib/push";
import { cn } from "@/lib/utils";
import type { AlertSettings } from "@/types/alerts";

const OFF: AlertSettings = { daily: false, games: false };

/** Turns story alerts on and off for this browser. */
export function AlertSwitches() {
  const settings = useSyncExternalStore(alertSettings.subscribe, alertSettings.read, alertSettings.readEmpty) ?? OFF;
  const install = useInstallState();
  const { games } = useFollowedGames();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (install === null) return <p className="text-sm text-foreground-muted">Loading…</p>;
  if (!canPush()) {
    return (
      <p className="rounded-card border border-border bg-surface p-4 text-foreground-muted">
        {install === "iphone" ? (
          <>
            On iPhone and iPad, alerts work once GamersHUD is on your Home Screen.{" "}
            <Link href="/app#install" className="font-semibold text-accent hover:text-accent-hover">Add it</Link>, then open it from there and
            come back to this page.
          </>
        ) : (
          "This browser can't show alerts. Try Chrome, Edge, Firefox or Safari."
        )}
      </p>
    );
  }

  async function change(next: AlertSettings) {
    setBusy(true);
    setMessage("");
    try {
      await changeAlerts(next, games);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const switches = [
    { key: "daily", title: "Top story of the day", detail: "One alert a day." },
    {
      key: "games",
      title: "Games you follow",
      detail: games.length === 0 ? "Follow a game to get its news." : `When there's news about ${games.length === 1 ? games[0].label : `any of your ${games.length} games`}.`,
    },
  ] as const;

  return (
    <div>
      <div className="divide-y divide-border rounded-card border border-border bg-surface">
        {switches.map(({ key, title, detail }) => (
          <button
            key={key}
            type="button"
            role="switch"
            aria-checked={settings[key]}
            disabled={busy}
            onClick={() => change({ ...settings, [key]: !settings[key] })}
            className="flex w-full items-center justify-between gap-4 p-4 text-left disabled:opacity-60"
          >
            <span>
              <span className="block font-bold text-foreground">{title}</span>
              <span className="block text-sm text-foreground-muted">{detail}</span>
            </span>
            <span aria-hidden className={cn("flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors", settings[key] ? "justify-end bg-accent" : "bg-foreground-subtle")}>
              <span className="size-5 rounded-full bg-white" />
            </span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-foreground-muted">Alerts come between 8 AM and 10 PM your time.</p>
      {message && <p role="alert" className="mt-2 text-sm font-semibold text-accent">{message}</p>}
    </div>
  );
}
