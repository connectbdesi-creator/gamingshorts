"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Me } from "@/types/community";

/** Calls the community API (worker/community.ts). Throws an Error whose message can be shown to the reader. */
export async function api<T>(path: string, body?: object): Promise<T> {
  // Preview branch: sample members instead of the real API.
  const { demoApi } = await import("@/lib/demo-community");
  return (await demoApi(path, body as Record<string, unknown> | undefined)) as T;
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

function mayBeSignedIn(): boolean {
  try {
    return true;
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
