export interface Env {
  ASSETS: Pick<Fetcher, "fetch">;
  DB: D1Database;
  /** Public identifier from Google Cloud, not a secret. Empty: signing in is off. */
  GOOGLE_CLIENT_ID: string;
}
