import { getSiteUrl } from "@/lib/site";

/** Google Analytics (GA4). The ID is public. Empty turns Google Analytics and its cookie question off. */
export const ANALYTICS_ID = "G-2K1YZBW7T0";

const CHOICE_KEY = "analytics-choice";
const ASK_ZONES = /^(Europe\/|Atlantic\/(Azores|Canary|Faeroe|Faroe|Madeira|Reykjavik)$|Arctic\/|Africa\/Ceuta$|Asia\/(Nicosia|Famagusta)$)/;

type Choice = "yes" | "no";
export type AnalyticsState = "on" | "off" | "ask";

const listeners = new Set<() => void>();
let asking = false;
let unsavedChoice: Choice | null = null;

function readChoice(): Choice | null {
  try {
    const saved = localStorage.getItem(CHOICE_KEY);
    if (saved === "yes" || saved === "no") return saved;
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
  return unsavedChoice;
}

/** Europe and the UK require a yes first. An unknown time zone is asked too. */
function mustAsk(): boolean {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return !zone || zone === "UTC" || ASK_ZONES.test(zone);
}

export function readAnalyticsState(): AnalyticsState {
  // Previews and local copies are not counted.
  if (!ANALYTICS_ID || location.hostname !== new URL(getSiteUrl()).hostname) return "off";
  if (asking) return "ask";
  const choice = readChoice();
  if (choice) return choice === "yes" ? "on" : "off";
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return "off";
  return mustAsk() ? "ask" : "on";
}

export function subscribeToAnalytics(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function openCookieSettings() {
  asking = true;
  listeners.forEach((listener) => listener());
}

export function saveAnalyticsChoice(choice: Choice) {
  asking = false;
  unsavedChoice = choice;
  try {
    localStorage.setItem(CHOICE_KEY, choice);
  } catch {
    // Kept in memory above.
  }
  if (choice === "no") stopAnalytics();
  listeners.forEach((listener) => listener());
}

type AnalyticsWindow = Window & { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean | undefined>;

export function startAnalytics() {
  const page = window as unknown as AnalyticsWindow;
  page[`ga-disable-${ANALYTICS_ID}`] = false;
  if (page.dataLayer) return;

  const queue: unknown[] = (page.dataLayer = []);
  // Google's script only reads `arguments` objects, not arrays.
  const gtag: (...command: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  };
  gtag("js", new Date());
  gtag("config", ANALYTICS_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
  document.head.append(script);
}

function stopAnalytics() {
  (window as unknown as AnalyticsWindow)[`ga-disable-${ANALYTICS_ID}`] = true;
  const domain = new URL(getSiteUrl()).hostname;
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (name === "_ga" || name.startsWith("_ga_")) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${domain}`;
    }
  }
}
