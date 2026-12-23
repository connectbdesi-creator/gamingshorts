import { sendStoryAlerts } from "./alerts";
import { handleCommunity } from "./community";
import type { Env } from "./env";
import { PUSHES_PER_RUN, pushNewReplies } from "./push";

// Static pages are served without running this: only /api/* gets here (wrangler.jsonc).
export default {
  async fetch(request, env, ctx) {
    if (!new URL(request.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET") return handleCommunity(request, env);

    // Holds only answers marked s-maxage, which are the same for everyone. A new key every 20 seconds
    // retires old ones on time, whatever the cache makes of the header.
    const key = new URL(request.url);
    key.searchParams.set("at", String(Math.floor(Date.now() / 20_000)));
    const cached = await caches.default.match(key.href);
    if (cached) return cached;
    const response = await handleCommunity(request, env);
    if (response.ok && response.headers.get("Cache-Control")?.includes("s-maxage")) {
      ctx.waitUntil(caches.default.put(key.href, response.clone()));
    }
    return response;
  },

  // Every few minutes (wrangler.jsonc).
  async scheduled(_event, env) {
    const sent = await pushNewReplies(env.DB);
    await sendStoryAlerts(env, PUSHES_PER_RUN - sent);
  },
} satisfies ExportedHandler<Env>;
