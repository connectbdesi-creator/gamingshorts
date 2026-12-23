"use client";

import { ANALYTICS_ID, openCookieSettings } from "@/lib/analytics";

export function CookieSettingsButton() {
  if (!ANALYTICS_ID) return null;
  return (
    <button type="button" onClick={openCookieSettings} className="py-1 hover:text-accent">
      Cookie settings
    </button>
  );
}
