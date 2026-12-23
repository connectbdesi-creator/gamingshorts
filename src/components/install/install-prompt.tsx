"use client";

import { Bell, Download, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { install, useInstallState } from "@/lib/install";
import { alertSettings } from "@/lib/push";

const DISMISSED_KEY = "install-dismissed-until";
const DISMISS_DAYS = 14;
const PAGES_KEY = "pages-read";
/** Only readers who stay are asked, never on arrival. */
const PAGES_BEFORE_ASKING = 3;

function readNumber(key: string): number {
  try {
    return Number(localStorage.getItem(key) ?? 0);
  } catch {
    return 0;
  }
}

function writeNumber(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Storage is blocked: the banner doesn't remember.
  }
}

const ACTION = "shrink-0 rounded-chip bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover";

/** Offers the app to returning readers, where the browser can install it, and alerts to those who have it. */
export function InstallPrompt() {
  const state = useInstallState();
  const alerts = useSyncExternalStore(alertSettings.subscribe, alertSettings.read, alertSettings.readEmpty);
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const pages = readNumber(PAGES_KEY) + 1;
    writeNumber(PAGES_KEY, pages);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads what this browser remembers
    setVisible(pages >= PAGES_BEFORE_ASKING && Date.now() >= readNumber(DISMISSED_KEY));
  }, [pathname]);

  if (!visible || pathname === "/app" || state === null || state === "other" || (state === "installed" && alerts)) return null;
  const Icon = state === "installed" ? Bell : Download;

  function dismiss() {
    writeNumber(DISMISSED_KEY, Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000);
    setVisible(false);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="flex w-full max-w-md items-center gap-3 rounded-card border border-border bg-surface p-3 shadow-2xl">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-accent/15 text-accent">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{state === "installed" ? "Turn on alerts" : "Get the app"}</p>
          <p className="text-xs text-foreground-subtle">{state === "installed" ? "Hear when there's news about your games." : "Free, with alerts for your games."}</p>
        </div>
        {state === "ready" ? (
          <button type="button" onClick={() => void install().then((yes) => yes || dismiss())} className={ACTION}>Install</button>
        ) : (
          <Link href="/app" onClick={dismiss} className={ACTION}>Show me</Link>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Not now"
          className="flex size-9 shrink-0 items-center justify-center text-foreground-subtle transition-colors hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
