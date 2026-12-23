"use client";

import { Check, Download } from "lucide-react";
import { PRIMARY_BUTTON } from "@/components/community/styles";
import { install, useInstallState } from "@/lib/install";

/** How to install the app in the browser this reader is using. */
export function InstallSteps() {
  const state = useInstallState();

  if (state === "installed") {
    return (
      <p className="flex items-center gap-2 text-foreground">
        <Check className="size-5 text-accent" /> The app is installed on this device.
      </p>
    );
  }
  if (state === "ready") {
    return (
      <button type="button" onClick={() => void install()} className={PRIMARY_BUTTON}>
        <Download className="size-4" /> Install the app
      </button>
    );
  }
  if (state === "iphone") {
    return (
      <ol className="list-decimal space-y-2 pl-5 text-foreground-muted">
        <li>Tap the Share button in your browser. In some versions of Safari it&apos;s behind the ••• button.</li>
        <li>Choose <strong className="text-foreground">Add to Home Screen</strong>, then <strong className="text-foreground">Add</strong>.</li>
        <li>Open GamersHUD from your Home Screen, then pick your games and turn on alerts there.</li>
      </ol>
    );
  }
  return (
    <ul className="list-disc space-y-2 pl-5 text-foreground-muted">
      <li><strong className="text-foreground">Android:</strong> open the browser&apos;s menu and choose Install app or Add to Home screen.</li>
      <li><strong className="text-foreground">Windows, Mac or Linux:</strong> in Chrome or Edge, use the install button in the address bar.</li>
      <li><strong className="text-foreground">iPhone and iPad:</strong> open gamershud.com, tap Share, then Add to Home Screen.</li>
    </ul>
  );
}
