"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SECONDARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage, setMe } from "@/lib/community";

/** Ends the session on this device and returns to the homepage. */
export function LogOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logOut() {
    setBusy(true);
    setError("");
    try {
      await api("/sign-out", {});
      router.push("/");
      setMe(null);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" disabled={busy} onClick={logOut} className={SECONDARY_BUTTON}>Log out</button>
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
    </>
  );
}
