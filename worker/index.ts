import { handleCommunity } from "./community";
import type { Env } from "./env";

// Static pages are served without running this: only /api/* gets here (wrangler.jsonc).
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith("/api/")) return handleCommunity(request, env);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
