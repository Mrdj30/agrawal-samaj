"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useCommunityPostsStore } from "@/lib/data/communityPosts";

export function NotificationBell() {
  const { unreadCount } = useCommunityPostsStore();

  return (
    <Link
      href="/notifications"
      aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-tint hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      {unreadCount > 0 ? (
        <span
          key={unreadCount}
          className="micro-badge-pop absolute top-1.5 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold leading-none text-white"
        >
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
