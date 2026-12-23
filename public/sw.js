// Shows notifications: story alerts (worker/alerts.ts) and replies (worker/push.ts).
// A push carries no text, so this asks the site what is new.
async function post(path, extra = {}) {
  const subscription = await self.registration.pushManager.getSubscription();
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: subscription.endpoint, ...extra }),
  });
  return res.json();
}

async function getMessage() {
  try {
    const { alert } = await post("/alerts/next");
    if (alert) return { ...alert, tag: "stories" };
  } catch {
    // Offline: try the replies, then the general text.
  }
  try {
    const { notifications } = await (await fetch("/api/notifications")).json();
    const latest = notifications.find((n) => !n.read);
    if (latest) {
      return { title: `${latest.author.name} replied to you`, body: latest.body || latest.pageTitle, url: "/notifications", tag: "replies" };
    }
  } catch {
    // Signed out or offline.
  }
  return { title: "New on GamersHUD", body: "Open it to see the latest.", url: "/", tag: "general" };
}

self.addEventListener("push", (event) => {
  event.waitUntil(
    getMessage().then(({ title, body, url, tag }) =>
      self.registration.showNotification(title, { body, tag, icon: "/icon-192.png", badge: "/badge-96.png", data: { url } })
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { tag, data } = event.notification;
  event.waitUntil(
    Promise.all([
      self.clients.openWindow(data?.url ?? "/notifications"),
      tag === "stories" ? post("/alerts/opened").catch(() => {}) : null,
    ])
  );
});

// A new version of this file takes over at once.
self.addEventListener("install", () => self.skipWaiting());
