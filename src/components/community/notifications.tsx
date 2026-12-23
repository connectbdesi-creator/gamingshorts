"use client";

import { useEffect, useState } from "react";
import { AlertSwitches } from "@/components/alerts/alert-switches";
import { CommentList } from "@/components/community/comment-list";
import { SignIn } from "@/components/community/sign-in";
import { SECONDARY_BUTTON } from "@/components/community/styles";
import { api, errorMessage, setMe, useSession } from "@/lib/community";
import { canPush, isPushOn, turnPushOff, turnPushOn } from "@/lib/push";
import type { Me, Notification } from "@/types/community";

export function Notifications() {
  const { status, me } = useSession();
  if (status === "loading") return <p className="text-sm text-foreground-muted">Loading…</p>;
  return (
    <div className="flex flex-col gap-10">
      {me ? <Replies key={me.id} me={me} /> : <SignIn label="Sign in to see replies to your comments" />}
      <section>
        <h2 className="headline mb-3 text-2xl text-foreground">Story alerts</h2>
        <AlertSwitches />
      </section>
    </div>
  );
}

function Replies({ me }: { me: Me }) {
  const [notifications, setNotifications] = useState<Notification[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    api<{ notifications: Notification[] }>("/notifications")
      .then(async (data) => {
        if (!current) return;
        setNotifications(data.notifications);
        if (!data.notifications.some((n) => !n.read)) return;
        await api("/notifications/read", {});
        setMe({ ...me, unread: 0 });
      })
      .catch((e) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
    // Once per visit: marking them read changes `me`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unread = notifications?.filter((n) => !n.read) ?? [];
  const read = notifications?.filter((n) => n.read) ?? [];

  return (
    <div className="flex flex-col gap-10">
      <PushSwitch />
      {!notifications ? (
        <p className="text-sm text-foreground-muted">{error || "Loading…"}</p>
      ) : notifications.length === 0 ? (
        <p className="text-foreground-muted">Nothing yet. When someone replies to you, it shows up here.</p>
      ) : (
        [{ title: "New", items: unread }, { title: "Earlier", items: read }].map(({ title, items }) =>
          items.length > 0 && (
            <section key={title}>
              <h2 className="headline mb-3 text-2xl text-foreground">{title}</h2>
              <CommentList comments={items} />
            </section>
          )
        )
      )}
    </div>
  );
}

function PushSwitch() {
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (canPush()) isPushOn().then(setOn, () => setOn(false));
  }, []);

  if (on === null) return null;

  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      await (on ? turnPushOff() : turnPushOn());
      setOn(!on);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-4">
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-bold text-foreground">Replies on this device</p>
        <p className="text-sm text-foreground-muted">
          {on ? "This browser tells you when someone replies." : "Get a notification when someone replies, even when the site is closed."}
        </p>
        {message && <p role="alert" className="mt-1 text-sm font-semibold text-accent">{message}</p>}
      </div>
      <button type="button" disabled={busy} onClick={toggle} className={SECONDARY_BUTTON}>{on ? "Turn off" : "Turn on"}</button>
    </div>
  );
}
