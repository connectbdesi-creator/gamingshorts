// Shows a notification when someone replies to a member (worker/push.ts).
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let title = "Someone replied to you";
      let body = "Open GamingShorts to read it.";
      try {
        const { notifications } = await (await fetch("/api/notifications")).json();
        const latest = notifications.find((n) => !n.read);
        if (latest) {
          title = `${latest.author.name} replied to you`;
          body = latest.body || latest.pageTitle;
        }
      } catch {
        // Signed out or offline: the general text is still true.
      }
      await self.registration.showNotification(title, { body, icon: "/icon-192.png", tag: "replies" });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/notifications"));
});
