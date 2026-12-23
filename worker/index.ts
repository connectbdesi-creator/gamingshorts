import { handleCommunity } from "./community";
import type { Env } from "./env";
import { pushNewReplies } from "./push";

// Static pages are served without running this: only /api/* gets here (wrangler.jsonc).
export default {
  async fetch(request, env, ctx) {
    if (!new URL(request.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET") return handleCommunity(request, env);

    // Holds only answers marked s-maxage, which are the same for everyone.
    const cached = await caches.default.match(request.url);
    if (cached) return cached;
    const response = await handleCommunity(request, env);
    if (response.ok && response.headers.get("Cache-Control")?.includes("s-maxage")) {
      ctx.waitUntil(caches.default.put(request.url, response.clone()));
    }
    return response;
  },

  // Every few minutes (wrangler.jsonc).
  async scheduled(_event, env) {
    await pushNewReplies(env.DB);
  },
} satisfies ExportedHandler<Env>;
