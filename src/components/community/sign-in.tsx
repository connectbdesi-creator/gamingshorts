"use client";

import { useRef, useState } from "react";
import { PRIMARY_BUTTON } from "@/components/community/styles";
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

function loadGoogle(): Promise<GoogleId> {
  return new Promise((resolve, reject) => {
    if (window.google) return resolve(window.google.accounts.id);
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = () => (window.google ? resolve(window.google.accounts.id) : reject());
    script.onerror = () => {
      script.remove();
      reject();
    };
    document.head.append(script);
  });
}

/** Google's code loads only after the reader asks to sign in. */
export function SignIn({ label = "Sign in with Google" }: { label?: string }) {
  const { status, googleClientId } = useSession();
  const [step, setStep] = useState<"idle" | "loading" | "shown">("idle");
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);

  async function start() {
    setStep("loading");
    setError("");
    try {
      const google = await loadGoogle();
      google.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          try {
            const { me } = await api<{ me: Me }>("/sign-in", { credential });
            setMe(me);
            await moveGamesToAccount(me);
          } catch (e) {
            setError(errorMessage(e));
          }
        },
      });
      const dark = document.documentElement.classList.contains("dark");
      google.renderButton(box.current!, { theme: dark ? "filled_black" : "outline", size: "large", text: "continue_with" });
      setStep("shown");
    } catch {
      setError("Google sign-in couldn't load. An ad blocker may be stopping it.");
      setStep("idle");
    }
  }

  if (status === "loading") return null;
  if (status === "unavailable" || !googleClientId) {
    return <p className="text-sm text-foreground-muted">Signing in isn&apos;t available right now.</p>;
  }

  return (
    <div>
      {step !== "shown" && (
        <button type="button" onClick={start} disabled={step === "loading"} className={PRIMARY_BUTTON}>
          {step === "loading" ? "Loading…" : label}
        </button>
      )}
      {/* Without this, browsers paint a white box behind Google's button on the dark theme. */}
      <div ref={box} style={{ colorScheme: "light" }} />
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-accent">{error}</p>}
    </div>
  );
}
