"use client";

import { api, mayBeSignedIn } from "@/lib/community";
import { createStoredValue } from "@/lib/stored-value";
import type { AlertSettings } from "@/types/alerts";
import type { FollowedGame } from "@/types/community";

// A browser has one push subscription. Replies and story alerts share it, so it
// is given up only when both are off.
const repliesOn = createStoredValue("reply-notifications", false);
/** Which story alerts are on. Null: none. */
export const alertSettings = createStoredValue<AlertSettings | null>("story-alerts", null);
/** What the site was last told, to notice when that is out of date. */
const lastSaved = createStoredValue("story-alerts-saved", "");

/** False on iPhones until the site is on the home screen. */
export function canPush(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function getSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Subscribes this browser, or returns the subscription it has. */
async function subscribe(): Promise<PushSubscription> {
  const { key } = await api<{ key: string }>("/push");
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

async function askAndSubscribe(): Promise<PushSubscription> {
  // First, while the tap still counts: iPhones only ask in answer to one.
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Your browser is blocking notifications for this site. You can allow them in its settings.");
  }
  return subscribe();
}

async function unsubscribeIfUnused(subscription: PushSubscription) {
  if (!repliesOn.read() && !alertSettings.read()) await subscription.unsubscribe();
}

// ── Replies ─────────────────────────────────────────────────────────────────

export async function isPushOn(): Promise<boolean> {
  return canPush() && Notification.permission === "granted" && repliesOn.read() && (await getSubscription()) !== null;
}

export async function turnPushOn(): Promise<void> {
  const subscription = await askAndSubscribe();
  await api("/push", { endpoint: subscription.endpoint });
  repliesOn.write(true);
}

export async function turnPushOff(): Promise<void> {
  const subscription = await getSubscription();
  if (subscription) await api("/push", { endpoint: subscription.endpoint, on: false });
  repliesOn.write(false);
  if (subscription) await unsubscribeIfUnused(subscription);
}

// ── Story alerts ────────────────────────────────────────────────────────────

function describe(subscription: PushSubscription, settings: AlertSettings, games: FollowedGame[]) {
  return {
    endpoint: subscription.endpoint,
    daily: settings.daily,
    games: settings.games ? games.map((g) => g.slug) : [],
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

async function save(subscription: PushSubscription, settings: AlertSettings, games: FollowedGame[]) {
  const wanted = describe(subscription, settings, games);
  if (JSON.stringify(wanted) === lastSaved.read()) return;
  await api("/alerts", wanted);
  lastSaved.write(JSON.stringify(wanted));
}

export async function changeAlerts(settings: AlertSettings, games: FollowedGame[]): Promise<void> {
  if (settings.daily || settings.games) {
    await save(await askAndSubscribe(), settings, games);
    alertSettings.write(settings);
    return;
  }
  const subscription = await getSubscription();
  if (subscription) await api("/alerts", { endpoint: subscription.endpoint, on: false });
  alertSettings.write(null);
  lastSaved.write("");
  if (subscription) await unsubscribeIfUnused(subscription);
}

/** Tells the site about newly followed games, a new time zone or a renewed subscription. */
export async function syncAlerts(games: FollowedGame[], signedIn: boolean): Promise<void> {
  const settings = alertSettings.read();
  // Until the account has loaded, a member's games are unknown.
  if (!settings || !canPush() || (!signedIn && mayBeSignedIn())) return;
  if (Notification.permission !== "granted") {
    alertSettings.write(null);
    lastSaved.write("");
    return;
  }
  await save((await getSubscription()) ?? (await subscribe()), settings, games);
}
