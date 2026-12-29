"use client";

import * as React from "react";
import { CheckCheck } from "lucide-react";
import { Eyebrow, Card, Badge, Button, EmptyState } from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import {
  useCommunityPostsStore,
  type PostType,
} from "@/lib/data/communityPosts";
import { cn } from "@/lib/utils";

const FILTERS: { key: "all" | PostType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "announcement", label: "Announcements" },
  { key: "event", label: "Events" },
  { key: "shok_sandesh", label: "Shok Sandesh" },
];

const TYPE_LABEL: Record<PostType, string> = {
  announcement: "Announcement",
  event: "Event",
  shok_sandesh: "Shok Sandesh",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead } =
    useCommunityPostsStore();
  const [filter, setFilter] = React.useState<"all" | PostType>("all");

  const filtered = notifications.filter((n) =>
    filter === "all" ? true : n.postType === filter
  );

  return (
    <MemberShell>
      <div className="space-y-6 max-w-[820px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>Updates</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Notifications{" "}
              {unreadCount > 0 ? (
                <span className="text-[20px] font-semibold text-primary">
                  ({unreadCount} unread)
                </span>
              ) : null}
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Announcements, events, and Shok Sandesh for approved members.
            </p>
          </div>

          {unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<CheckCheck className="h-4 w-4" />}
              onClick={markAllRead}
            >
              Mark all read
            </Button>
          ) : null}
        </div>

        {/* Type filters */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const count =
              f.key === "all"
                ? notifications.length
                : notifications.filter((n) => n.postType === f.key).length;
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "min-h-[40px] rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-primary bg-tint text-primary"
                    : "border-border bg-surface text-ink hover:bg-canvas"
                )}
              >
                {f.label} · {count}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="Updates for this category will appear here when published."
          />
        ) : (
          <Card className="divide-y divide-border overflow-hidden">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "p-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4",
                  !n.read && "bg-tint/30"
                )}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        n.postType === "announcement"
                          ? "primary"
                          : n.postType === "shok_sandesh"
                          ? "neutral"
                          : "success"
                      }
                    >
                      {TYPE_LABEL[n.postType]}
                    </Badge>
                    <span className="text-[13px] text-muted">
                      {formatDate(n.createdAt)}
                    </span>
                    {!n.read ? (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                        Unread
                      </span>
                    ) : (
                      <span className="text-[12px] font-medium text-muted">
                        Read
                      </span>
                    )}
                  </div>
                  <h2 className="text-[17px] font-semibold text-ink">
                    {n.title}
                  </h2>
                  <p className="text-[15px] leading-[1.6] text-ink/85">
                    {n.body}
                  </p>
                </div>

                {!n.read ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markRead(n.id)}
                    className="shrink-0"
                  >
                    Mark read
                  </Button>
                ) : null}
              </div>
            ))}
          </Card>
        )}
      </div>
    </MemberShell>
  );
}
