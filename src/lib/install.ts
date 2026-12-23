"use client";

import { useSyncExternalStore } from "react";

// Chrome and Edge offer installing through this event, which TypeScript doesn't know yet.
// Safari and Firefox have no such thing: there, the reader adds the site by hand.
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "ready": we can offer it with a button. "iphone": only through the Share menu. */
export type InstallState = "installed" | "ready" | "iphone" | "other";

let offer: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event as BeforeInstallPromptEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    installed = true;
    changed();
  });
}

function getState(): InstallState {
  if (installed || window.matchMedia("(display-mode: standalone)").matches) return "installed";
  if (offer) return "ready";
  // iPads say they are Macs, but Macs have no touch screen.
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1) ? "iphone" : "other";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Null until the page has loaded. */
export function useInstallState(): InstallState | null {
  return useSyncExternalStore(subscribe, getState, () => null);
}

/** Returns whether the reader said yes. */
export async function install(): Promise<boolean> {
  const event = offer;
  if (!event) return false;
  // An offer works once, whatever the answer.
  offer = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  installed ||= outcome === "accepted";
  changed();
  return installed;
}
