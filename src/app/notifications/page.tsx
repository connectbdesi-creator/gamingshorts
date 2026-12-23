import type { Metadata } from "next";
import { Notifications } from "@/components/community/notifications";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

export default function NotificationsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="headline mb-6 text-4xl text-foreground">Notifications</h1>
      <Notifications />
    </div>
  );
}
