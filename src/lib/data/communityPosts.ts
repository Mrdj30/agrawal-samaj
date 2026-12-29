"use client";

import * as React from "react";

export type PostType = "announcement" | "event" | "shok_sandesh";
export type PostStatus = "draft" | "scheduled" | "published" | "archived";

export interface CommunityPost {
  id: string;
  postType: PostType;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  photoUrl?: string;
  publishDate: string;
  expiryDate?: string;
  status: PostStatus;
  createdAt: string;
}

export interface CommunityNotification {
  id: string;
  postId?: string;
  postType: PostType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

const POSTS_KEY = "samaj_community_posts_v1";
const NOTIFS_KEY = "samaj_community_notifications_v1";
const EVENT_NAME = "samaj-posts-updated";

export const INITIAL_POSTS: CommunityPost[] = [
  {
    id: "post-ann-1",
    postType: "announcement",
    title: "Annual general meeting schedule",
    description:
      "All approved Samaj families are invited to attend the annual general meeting at Samaj Bhavan. Agenda includes community hall renovation and scholarship updates.",
    date: "2027-01-17",
    time: "10:30 AM",
    venue: "Samaj Bhavan, Akola",
    publishDate: "2026-12-28",
    expiryDate: "2027-01-20",
    status: "published",
    createdAt: "2026-12-28T09:00:00Z",
  },
  {
    id: "post-ev-1",
    postType: "event",
    title: "New Year Samaj Milan",
    description:
      "Join families across Akola for our annual New Year gathering with cultural programmes and community lunch.",
    date: "2027-01-10",
    time: "10:00 AM",
    venue: "Samaj Bhavan, Akola",
    photoUrl: "/images/gallery-diwali.jpg",
    publishDate: "2026-12-20",
    expiryDate: "2027-01-12",
    status: "published",
    createdAt: "2026-12-20T08:00:00Z",
  },
  {
    id: "post-shok-1",
    postType: "shok_sandesh",
    title: "In remembrance",
    description:
      "The Samaj extends its heartfelt condolences to the Bansal family. Prayer meeting details are available from the Samaj office.",
    date: "2026-12-27",
    time: "05:00 PM",
    venue: "Samaj Bhavan, Akola",
    publishDate: "2026-12-27",
    expiryDate: "2027-01-03",
    status: "published",
    createdAt: "2026-12-27T11:00:00Z",
  },
  {
    id: "post-arch-1",
    postType: "event",
    title: "Diwali Sneh Milan 2026",
    description: "Completed community gathering and family dinner.",
    date: "2026-11-15",
    time: "06:30 PM",
    venue: "Samaj Bhavan, Akola",
    publishDate: "2026-11-01",
    expiryDate: "2026-11-20",
    status: "archived",
    createdAt: "2026-11-01T08:00:00Z",
  },
];

export const INITIAL_NOTIFICATIONS: CommunityNotification[] = [
  {
    id: "notif-1",
    postId: "post-ann-1",
    postType: "announcement",
    title: "Important announcement: Annual general meeting schedule",
    body: "All approved Samaj families are invited to attend on 17 Jan 2027 at Samaj Bhavan.",
    createdAt: "2026-12-28T09:00:00Z",
    read: false,
  },
  {
    id: "notif-2",
    postId: "post-ev-1",
    postType: "event",
    title: "New event: New Year Samaj Milan",
    body: "10 Jan 2027 · 10:00 AM · Samaj Bhavan, Akola",
    createdAt: "2026-12-20T08:00:00Z",
    read: false,
  },
  {
    id: "notif-3",
    postId: "post-shok-1",
    postType: "shok_sandesh",
    title: "Shok Sandesh: In remembrance",
    body: "The Samaj extends its condolences to the Bansal family.",
    createdAt: "2026-12-27T11:00:00Z",
    read: true,
  },
];

function getTodayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(n.getDate()).padStart(2, "0")}`;
}

export function isPostExpired(post: CommunityPost): boolean {
  if (post.status === "archived") return true;
  if (!post.expiryDate) return false;
  return post.expiryDate < getTodayIso();
}

export function loadPosts(): CommunityPost[] {
  if (typeof window === "undefined") return INITIAL_POSTS;
  try {
    const raw = window.localStorage.getItem(POSTS_KEY);
    if (!raw) return INITIAL_POSTS;
    const parsed = JSON.parse(raw) as CommunityPost[];
    return Array.isArray(parsed) ? parsed : INITIAL_POSTS;
  } catch {
    return INITIAL_POSTS;
  }
}

export function savePosts(posts: CommunityPost[]) {
  try {
    window.localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Ignore storage errors.
  }
}

export function loadNotifications(): CommunityNotification[] {
  if (typeof window === "undefined") return INITIAL_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(NOTIFS_KEY);
    if (!raw) return INITIAL_NOTIFICATIONS;
    const parsed = JSON.parse(raw) as CommunityNotification[];
    return Array.isArray(parsed) ? parsed : INITIAL_NOTIFICATIONS;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

export function saveNotifications(notifs: CommunityNotification[]) {
  try {
    window.localStorage.setItem(NOTIFS_KEY, JSON.stringify(notifs));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Ignore storage errors.
  }
}

export function pushNotificationForPost(post: CommunityPost) {
  const prefix =
    post.postType === "announcement"
      ? "Important announcement"
      : post.postType === "shok_sandesh"
      ? "Shok Sandesh"
      : "New event";
  const current = loadNotifications();
  const next: CommunityNotification[] = [
    {
      id: `notif-${Date.now()}`,
      postId: post.id,
      postType: post.postType,
      title: `${prefix}: ${post.title}`,
      body: post.description.slice(0, 180),
      createdAt: new Date().toISOString(),
      read: false,
    },
    ...current,
  ];
  saveNotifications(next);
}

export function useCommunityPostsStore() {
  const [posts, setPosts] = React.useState<CommunityPost[]>(INITIAL_POSTS);
  const [notifications, setNotifications] = React.useState<
    CommunityNotification[]
  >(INITIAL_NOTIFICATIONS);

  const sync = React.useCallback(() => {
    setPosts(loadPosts());
    setNotifications(loadNotifications());
  }, []);

  React.useEffect(() => {
    sync();
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const markRead = React.useCallback((id: string) => {
    const next = loadNotifications().map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    saveNotifications(next);
  }, []);

  const markAllRead = React.useCallback(() => {
    const next = loadNotifications().map((n) => ({ ...n, read: true }));
    saveNotifications(next);
  }, []);

  const activePosts = React.useMemo(
    () => posts.filter((p) => p.status === "published" && !isPostExpired(p)),
    [posts]
  );

  const unreadCount = React.useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return {
    posts,
    activePosts,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    refresh: sync,
  };
}
