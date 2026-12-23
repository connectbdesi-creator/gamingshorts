"use client";

import { useEffect, useRef, useState } from "react";
import { SECONDARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage, setMe, useSession } from "@/lib/community";
import { moveGamesToAccount } from "@/lib/followed-games";
import type { Me } from "@/types/community";

interface GoogleId {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: { theme: string; size: string; text: string }): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

let google: Promise<GoogleId> | null = null;
/** Every sign-in box on the page shows the error, since Google takes one callback for all of them. */
const errorListeners = new Set<(message: string) => void>();

async function signIn({ credential }: { credential: string }) {
  try {
    const { me } = await api<{ me: Me }>("/sign-in", { credential });
    setMe(me);
    await moveGamesToAccount(me);
  } catch (e) {
    errorListeners.forEach((show) => show(errorMessage(e)));
  }
}

function loadGoogle(clientId: string): Promise<GoogleId> {
  google ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = () => {
      const id = window.google?.accounts.id;
      if (!id) return reject();
      id.initialize({ client_id: clientId, callback: signIn });
      resolve(id);
    };
    script.onerror = () => {
      script.remove();
      reject();
    };
    document.head.append(script);
  }).catch((e) => {
    google = null; // so "Try again" can
    throw e;
  });
  return google;
}

/** Google's own button, so signing in takes one click. Its code loads only when the button is about to be seen. */
export function SignIn({ label }: { label?: string }) {
  const { status, googleClientId } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const ready = status === "ready" && Boolean(googleClientId);

  useEffect(() => {
    const parent = box.current;
    if (!ready || !parent) return;
    let current = true;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        try {
          const id = await loadGoogle(googleClientId);
          if (!current) return;
          const dark = document.documentElement.classList.contains("dark");
          id.renderButton(parent, { theme: dark ? "filled_black" : "outline", size: "large", text: "continue_with" });
        } catch {
          if (current) setFailed(true);
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(parent);
    errorListeners.add(setError);
    return () => {
      current = false;
      observer.disconnect();
      errorListeners.delete(setError);
    };
  }, [ready, googleClientId, attempt]);

  if (status === "loading") return null;
  if (!ready) {
    return <p className="text-sm text-foreground-muted">Signing in isn&apos;t available right now.</p>;
  }

  return (
    <div>
      {label && <p className="mb-2 text-sm font-semibold text-foreground">{label}</p>}
      {/* The height is kept so the page doesn't jump. Without the light color scheme, browsers paint a white box
          behind Google's button on the dark theme. */}
      <div ref={box} className={failed ? "hidden" : "min-h-11"} style={{ colorScheme: "light" }} />
      {failed && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-foreground-muted">
            Google sign-in couldn&apos;t load. An ad blocker may be stopping it.
          </p>
          <button
            type="button"
            className={SECONDARY_BUTTON}
            onClick={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-accent">{error}</p>}
    </div>
  );
}
