import { ExternalLink } from "lucide-react";
import { PictureCredit } from "@/components/media/picture-credit";
import { RemoteImage } from "@/components/media/remote-image";
import { formatDate } from "@/lib/format";
import { hasDatePassed } from "@/lib/game-info";
import { largeImage, smallImage } from "@/lib/images";
import { cn } from "@/lib/utils";
import type { CardImage } from "@/types/card";
import type { GameInfo } from "@/types/game-info";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2 text-sm">
      <span className="w-28 shrink-0 font-semibold text-foreground">{label}</span>
      <span className="text-foreground-muted">{value}</span>
    </div>
  );
}

/**
 * What we know about a game, from RAWG (data/games.json) and, when RAWG has no
 * picture, the official one from the game's latest story. Many games have no
 * RAWG entry, so either may be missing.
 */
export function GameInfoPanel({ name, info, image: storyImage }: { name: string; info?: GameInfo; image?: CardImage }) {
  const image = info?.image ?? storyImage;
  const picture = info?.background_image ?? image?.url;
  if (!picture && !info) return null;

  return (
    <div className={cn("mb-10 grid overflow-hidden rounded-card border border-border bg-surface", picture && "md:grid-cols-[1.4fr_1fr]")}>
      {picture && (
        <div className="relative aspect-video w-full overflow-hidden bg-background-elevated md:aspect-auto md:min-h-72">
          <RemoteImage src={largeImage(picture)} alt={`${name} artwork`} priority />
        </div>
      )}

      <div className="flex min-w-0 flex-col justify-center gap-4 p-5">
        {info && <Details info={info} />}
        {!info?.background_image && image && <PictureCredit card={{ image }} />}
      </div>
    </div>
  );
}

function SourceLink({ name, url }: { name: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener" className="font-medium text-accent hover:text-accent-hover">
      {name}
    </a>
  );
}

function Details({ info }: { info: GameInfo }) {
  const releaseDate = info.released ? formatDate(info.released) : info.release_window;
  return (
    <>
      {info.description && (
        <p className="line-clamp-3 text-sm leading-relaxed text-foreground-muted">
          {info.description}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        {releaseDate && <InfoRow label="Release date" value={info.note ? `${releaseDate} (${info.note})` : releaseDate} />}
        {info.ports?.map((port) => (
          <InfoRow
            key={port.released}
            label={hasDatePassed(port.released) ? "Also out" : "Also coming"}
            value={`${port.platforms.join(", ")}, ${formatDate(port.released)}${port.note ? ` (${port.note})` : ""}`}
          />
        ))}
        {info.developers.length > 0 && (
          <InfoRow label="Developer(s)" value={info.developers.join(", ")} />
        )}
        {info.publishers.length > 0 && (
          <InfoRow label="Publisher(s)" value={info.publishers.join(", ")} />
        )}
        {info.genres.length > 0 && <InfoRow label="Genres" value={info.genres.join(", ")} />}
        {info.platforms.length > 0 && (
          <InfoRow label="Platforms" value={info.platforms.join(", ")} />
        )}
      </div>

      {info.screenshots.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {info.screenshots.map((url, index) => (
            <div
              key={url}
              className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-chip bg-background-elevated"
            >
              <RemoteImage src={smallImage(url)} alt={`${info.name} screenshot ${index + 1}`} />
            </div>
          ))}
        </div>
      )}

      {info.stores.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            Where to play
          </span>
          {info.stores.map((store) => (
            <a
              key={store.url}
              href={store.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-chip border border-border px-2.5 py-1 text-xs font-medium text-foreground-muted transition-colors hover:border-accent/50 hover:text-foreground"
            >
              {store.name}
              <ExternalLink className="size-3" />
            </a>
          ))}
        </div>
      )}

      <p className="text-xs text-foreground-subtle">
        {releaseDate && info.date_source && (
          <>
            Release date from <SourceLink {...info.date_source} />.{" "}
          </>
        )}
        {info.fetched_at && (
          <>
            {info.background_image ? "Game details and pictures" : "Game details"} from <SourceLink name="RAWG" url="https://rawg.io/" />.
          </>
        )}
      </p>
    </>
  );
}
