"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Me } from "@/types/community";

/** Calls the community API (worker/community.ts). Throws an Error whose message can be shown to the reader. */
export async function api<T>(path: string, body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: body ? "POST" : "GET",
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("You seem to be offline. Please try again.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? "The community isn't available right now.");
  return data;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

// Remembers that this browser has signed in, so other visitors' page views never call the API.
const SIGNED_IN_KEY = "signed-in";

export interface Session {
  status: "loading" | "ready" | "unavailable";
  me: Me | null;
  googleClientId: string;
}

const LOADING: Session = { status: "loading", me: null, googleClientId: "" };
let session = LOADING;
let request: Promise<void> | null = null;
const listeners = new Set<() => void>();

function update(next: Session) {
  session = next;
  try {
    if (next.me) localStorage.setItem(SIGNED_IN_KEY, "1");
    else if (next.status === "ready") localStorage.removeItem(SIGNED_IN_KEY);
  } catch {
    // Storage is blocked: the next page simply asks again.
  }
  listeners.forEach((listener) => listener());
}

export function setMe(me: Me | null) {
  update({ ...session, status: "ready", me });
}

export function loadSession(): Promise<void> {
  request ??= api<Omit<Session, "status">>("/me")
    .then(({ me, googleClientId }) => update({ status: "ready", me, googleClientId }))
    .catch(() => update({ ...LOADING, status: "unavailable" }));
  return request;
}

export function mayBeSignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_KEY) !== null;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** `onlyIfReturning` skips the request for browsers that never signed in. */
export function useSession({ onlyIfReturning = false } = {}): Session {
  useEffect(() => {
    if (!onlyIfReturning || mayBeSignedIn()) void loadSession();
  }, [onlyIfReturning]);
  return useSyncExternalStore(subscribe, () => session, () => LOADING);
}
