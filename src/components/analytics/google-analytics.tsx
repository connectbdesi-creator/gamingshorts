"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { readAnalyticsState, saveAnalyticsChoice, startAnalytics, subscribeToAnalytics } from "@/lib/analytics";

const BUTTON = "flex-1 rounded-chip border border-border px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent";

/** Loads Google Analytics where it is allowed, and asks first where the law requires it. */
export function GoogleAnalytics() {
  const state = useSyncExternalStore(subscribeToAnalytics, readAnalyticsState, () => "off" as const);

  useEffect(() => {
    if (state === "on") startAnalytics();
  }, [state]);

  if (state !== "ask") return null;

  return (
    <section aria-label="Cookie choice" className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="flex w-full max-w-md flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-2xl">
        <p className="text-sm leading-relaxed text-foreground">
          Can we use Google Analytics cookies to see which stories get read? The site works the same either way.{" "}
          <Link href="/privacy-policy" prefetch={false} className="font-medium text-accent hover:text-accent-hover">
            Privacy policy
          </Link>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => saveAnalyticsChoice("no")} className={BUTTON}>No thanks</button>
          <button type="button" onClick={() => saveAnalyticsChoice("yes")} className={BUTTON}>Allow</button>
        </div>
      </div>
    </section>
  );
}
