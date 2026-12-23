"use client";

import { api } from "@/lib/community";

/** False on iPhones until the site is on the home screen. */
export function canPush(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function getSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function isPushOn(): Promise<boolean> {
  return canPush() && Notification.permission === "granted" && (await getSubscription()) !== null;
}

export async function turnPushOn(): Promise<void> {
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Your browser is blocking notifications for this site. You can allow them in its settings.");
  }
  const { key } = await api<{ key: string }>("/push");
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const subscription = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await api("/push", { endpoint: subscription.endpoint });
}

export async function turnPushOff(): Promise<void> {
  const subscription = await getSubscription();
  if (!subscription) return;
  await api("/push", { endpoint: subscription.endpoint, on: false });
  await subscription.unsubscribe();
}
