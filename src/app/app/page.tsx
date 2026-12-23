import type { Metadata } from "next";
import { AlertSwitches } from "@/components/alerts/alert-switches";
import { GamePicker } from "@/components/games/game-picker";
import { InstallSteps } from "@/components/install/install-steps";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards } from "@/lib/cards";
import { getTopGames } from "@/lib/games";
import { pageSchema } from "@/lib/schema";
import { pageMetadata, SITE_NAME } from "@/lib/site";

const TITLE = `Get the ${SITE_NAME} app`;
const DESCRIPTION = `Put ${SITE_NAME} on your phone or computer and get an alert when there's news about your games. Free, no account needed.`;
const SUGGESTED_GAMES = 16;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/app" });

function Step({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <h2 id={`${id}-title`} className="headline mb-3 text-2xl text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export default function AppPage() {
  const games = getTopGames(getAllCards(), SUGGESTED_GAMES).map(({ slug, label }) => ({ slug, label }));
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-8">
      <JsonLd data={pageSchema({ name: TITLE, description: DESCRIPTION, pathname: "/app" })} />
      <header>
        <h1 className="headline text-4xl text-foreground">{TITLE}</h1>
        <p className="mt-2 text-lg text-foreground-muted">
          News about your games, on your phone or computer. Free, no account needed.
        </p>
      </header>
      <Step id="alerts" title="Alerts"><AlertSwitches /></Step>
      <Step id="games" title="Games you follow"><GamePicker suggestions={games} /></Step>
      <Step id="install" title="Install"><InstallSteps /></Step>
    </div>
  );
}
