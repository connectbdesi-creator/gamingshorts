import type { CategorySlug } from "@/lib/categories";

export interface RssSource {
  name: string;
  url: string;
  /**
   * Nudges the model toward a default category for this outlet (e.g. an
   * industry trade pub almost always publishes "industry" news). The model
   * still reads the actual article and can override it — this just breaks
   * ties and steers ambiguous cases.
   */
  defaultCategory?: CategorySlug;
}

/**
 * Every outlet the news is collected from. The About page lists them. Feed addresses move over time: pushing a change
 * here makes .github/workflows/check-feeds.yml read each one, and `pnpm feeds` does the same by hand.
 *
 * Nintendo publishes no feed of its own, so Nintendo Life and Nintendo Everything cover it.
 */
export const RSS_SOURCES: RssSource[] = [
  // Consumer press
  { name: "IGN", url: "https://www.ign.com/rss/articles/feed?tags=games" },
  { name: "Kotaku", url: "https://kotaku.com/feed" },
  { name: "Polygon", url: "https://www.polygon.com/rss/index.xml" },
  { name: "GameSpot", url: "https://www.gamespot.com/feeds/game-news/" },
  { name: "Eurogamer", url: "https://www.eurogamer.net/feed" },
  { name: "PC Gamer", url: "https://www.pcgamer.com/rss/" },
  { name: "Rock Paper Shotgun", url: "https://www.rockpapershotgun.com/feed" },
  { name: "VG247", url: "https://www.vg247.com/feed" },
  { name: "GamesRadar+", url: "https://www.gamesradar.com/feeds.xml" },
  { name: "VGC", url: "https://www.videogameschronicle.com/feed/" },
  { name: "Game Rant", url: "https://gamerant.com/feed/" },
  { name: "TheGamer", url: "https://www.thegamer.com/feed/" },
  { name: "Insider Gaming", url: "https://insider-gaming.com/feed/" },
  { name: "Game Informer", url: "https://gameinformer.com/news.xml" },
  { name: "Destructoid", url: "https://www.destructoid.com/feed/" },
  { name: "Shacknews", url: "https://www.shacknews.com/feed/rss" },
  { name: "TechRaptor", url: "https://techraptor.net/rss.xml" },
  { name: "DualShockers", url: "https://www.dualshockers.com/feed/" },

  // Platform-specific
  { name: "Nintendo Life", url: "https://www.nintendolife.com/feeds/latest" },
  { name: "Push Square", url: "https://www.pushsquare.com/feeds/latest", defaultCategory: "reviews" },
  { name: "Pure Xbox", url: "https://www.purexbox.com/feeds/latest" },
  { name: "Nintendo Everything", url: "https://nintendoeverything.com/feed/" },
  { name: "GamingOnLinux", url: "https://www.gamingonlinux.com/article_rss.php" },
  { name: "Pocket Gamer", url: "https://www.pocketgamer.com/news/index.rss" },
  { name: "UploadVR", url: "https://www.uploadvr.com/rss/" },
  { name: "Road to VR", url: "https://www.roadtovr.com/feed/" },

  // Genres
  { name: "RPG Site", url: "https://www.rpgsite.net/feed" },
  { name: "MassivelyOP", url: "https://massivelyop.com/feed/" },

  // Esports
  { name: "Esports Insider", url: "https://esportsinsider.com/feed", defaultCategory: "esports" },
  { name: "Dot Esports", url: "https://dotesports.com/feed", defaultCategory: "esports" },
  { name: "Dexerto", url: "https://www.dexerto.com/feed/" },
  { name: "HLTV", url: "https://www.hltv.org/rss/news", defaultCategory: "esports" },

  // Official sources
  { name: "PlayStation Blog", url: "https://blog.playstation.com/feed/" },
  { name: "Xbox Wire", url: "https://news.xbox.com/en-us/feed/" },
  { name: "Steam", url: "https://store.steampowered.com/feeds/news.xml" },
  { name: "Bungie", url: "https://www.bungie.net/en/rss/News" },

  // Trade / industry
  { name: "GamesIndustry.biz", url: "https://www.gamesindustry.biz/feed", defaultCategory: "industry" },
  { name: "Game Developer", url: "https://www.gamedeveloper.com/rss.xml", defaultCategory: "industry" },
  { name: "PocketGamer.biz", url: "https://www.pocketgamer.biz/rss/", defaultCategory: "industry" },
  { name: "GamesBeat", url: "https://gamesbeat.com/feed/", defaultCategory: "industry" },

  // Regional
  { name: "Automaton", url: "https://automaton-media.com/en/feed/" },
  { name: "Gematsu", url: "https://www.gematsu.com/feed" },
  { name: "Siliconera", url: "https://www.siliconera.com/feed/" },
];
