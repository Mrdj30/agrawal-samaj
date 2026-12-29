"use client";

import * as React from "react";
import {
  Calendar,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  EmptyState,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import {
  isPostExpired,
  loadPosts,
  pushNotificationForPost,
  savePosts,
  type CommunityPost,
  type PostStatus,
  type PostType,
} from "@/lib/data/communityPosts";

const TYPE_LABELS: Record<PostType, string> = {
  announcement: "Important announcement",
  event: "Event / Karyakram",
  shok_sandesh: "Shok Sandesh",
};

const EMPTY_FORM = {
  postType: "announcement" as PostType,
  title: "",
  description: "",
  date: "2027-01-25",
  time: "10:00 AM",
  venue: "Samaj Bhavan, Akola",
  photoUrl: "",
  publishDate: "2026-12-29",
  expiryDate: "",
};

export default function ContentManagementPage() {
  const [posts, setPosts] = React.useState<CommunityPost[]>([]);
  const [tab, setTab] = React.useState<"published" | "scheduled" | "archive">(
    "published"
  );
  const [mode, setMode] = React.useState<"list" | "form" | "preview">("list");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [targetAction, setTargetAction] = React.useState<PostStatus>("published");
  const [feedback, setFeedback] = React.useState("");
  const [error, setError] = React.useState("");
  const [rsvpCounts, setRsvpCounts] = React.useState<
    Record<string, { going: number; notGoing: number }>
  >({});

  React.useEffect(() => {
    setPosts(loadPosts());
    fetch("/api/events/rsvp", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            counts?: Record<string, { going: number; notGoing: number }>;
          } | null
        ) => {
          if (data?.ok && data.counts) {
            setRsvpCounts(data.counts);
          }
        }
      )
      .catch(() => {});
  }, []);

  const publishedList = posts.filter(
    (p) => p.status === "published" && !isPostExpired(p)
  );
  const scheduledList = posts.filter(
    (p) => (p.status === "scheduled" || p.status === "draft") && !isPostExpired(p)
  );
  const archivedList = posts.filter((p) => isPostExpired(p));

  const currentList =
    tab === "published"
      ? publishedList
      : tab === "scheduled"
      ? scheduledList
      : archivedList;

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setMode("form");
  };

  const openEdit = (p: CommunityPost) => {
    setEditingId(p.id);
    setForm({
      postType: p.postType,
      title: p.title,
      description: p.description,
      date: p.date,
      time: p.time,
      venue: p.venue,
      photoUrl: p.photoUrl ?? "",
      publishDate: p.publishDate,
      expiryDate: p.expiryDate ?? "",
    });
    setError("");
    setMode("form");
  };

  const openPreview = (desiredStatus: PostStatus) => {
    if (!form.title.trim() || !form.description.trim()) {
      setError("Title and description are required.");
      return;
    }
    setError("");
    setTargetAction(desiredStatus);
    setMode("preview");
  };

  const commitPost = (finalStatus: PostStatus) => {
    const nowIso = new Date().toISOString();
    const record: CommunityPost = {
      id: editingId ?? `post-${Date.now()}`,
      postType: form.postType,
      title: form.title.trim(),
      description: form.description.trim(),
      date: form.date,
      time: form.time,
      venue: form.venue.trim(),
      photoUrl: form.photoUrl.trim() || undefined,
      publishDate: form.publishDate,
      expiryDate: form.expiryDate || undefined,
      status: finalStatus,
      createdAt: nowIso,
    };

    const next = editingId
      ? posts.map((p) => (p.id === editingId ? record : p))
      : [record, ...posts];

    setPosts(next);
    savePosts(next);

    if (finalStatus === "published") {
      pushNotificationForPost(record);
      setFeedback(
        `Published "${record.title}" and sent a notification to approved members.`
      );
      setTab("published");
    } else if (finalStatus === "scheduled") {
      setFeedback(`Scheduled "${record.title}" for ${record.publishDate}.`);
      setTab("scheduled");
    } else {
      setFeedback(`Saved "${record.title}" as draft.`);
      setTab("scheduled");
    }
    setMode("list");
    setEditingId(null);
  };

  const handleDelete = (id: string, title: string) => {
    const next = posts.filter((p) => p.id !== id);
    setPosts(next);
    savePosts(next);
    setFeedback(`Deleted "${title}".`);
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>Website & app administration</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Content management
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Create, edit, schedule, publish and archive Events / Karyakram,
              Shok Sandesh, and Important announcements.
            </p>
          </div>

          {mode === "list" ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreate}
            >
              Create post
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setMode("list")}>
              ← Back to list
            </Button>
          )}
        </div>

        {feedback ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-3.5 text-[14px] font-medium text-success"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {feedback}
            </span>
            <button
              type="button"
              onClick={() => setFeedback("")}
              className="font-semibold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {mode === "preview" ? (
          <Card className="p-6 space-y-5 max-w-[760px]">
            <div className="flex items-center justify-between">
              <div>
                <Eyebrow>Preview before confirming</Eyebrow>
                <h2 className="mt-1 text-[20px] font-bold text-ink">
                  {TYPE_LABELS[form.postType]}
                </h2>
              </div>
              <Badge
                variant={
                  targetAction === "published"
                    ? "success"
                    : targetAction === "scheduled"
                    ? "saffron"
                    : "neutral"
                }
              >
                {targetAction === "published"
                  ? "Publish now"
                  : targetAction === "scheduled"
                  ? `Scheduled ${form.publishDate}`
                  : "Draft"}
              </Badge>
            </div>

            {/* Shok Sandesh renders plain and respectful with no animation */}
            <div
              className={
                form.postType === "shok_sandesh"
                  ? "rounded-2xl border border-border bg-surface p-6 space-y-2"
                  : form.postType === "announcement"
                  ? "rounded-2xl border border-[#EBD5DC] bg-tint p-6 space-y-2"
                  : "rounded-2xl border border-border bg-canvas p-6 space-y-2"
              }
            >
              <p className="text-[13px] font-semibold uppercase text-muted">
                {TYPE_LABELS[form.postType]}
              </p>
              <h3 className="text-[22px] font-bold text-ink">{form.title}</h3>
              <p className="text-[15px] leading-relaxed text-ink/90">
                {form.description}
              </p>
              <p className="pt-2 text-[14px] text-muted">
                {form.date} · {form.time} · {form.venue}
              </p>
              {form.expiryDate ? (
                <p className="text-[13px] text-muted">
                  Auto-archives after {form.expiryDate}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                leftIcon={<Send className="h-4 w-4" />}
                onClick={() => commitPost(targetAction)}
              >
                {targetAction === "published"
                  ? "Confirm & publish (notify members)"
                  : targetAction === "scheduled"
                  ? "Confirm schedule"
                  : "Save draft"}
              </Button>
              <Button variant="outline" onClick={() => setMode("form")}>
                Edit details
              </Button>
            </div>
          </Card>
        ) : mode === "form" ? (
          <Card className="p-6 space-y-4 max-w-[760px]">
            <h2 className="text-[18px] font-bold text-ink">
              {editingId ? "Edit content item" : "New content item"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Type *"
                value={form.postType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, postType: e.target.value as PostType }))
                }
                options={[
                  { label: "Important announcement", value: "announcement" },
                  { label: "Event / Karyakram", value: "event" },
                  { label: "Shok Sandesh", value: "shok_sandesh" },
                ]}
              />
              <Input
                label="Title *"
                placeholder="Enter a clear title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>

            <Textarea
              label="Description *"
              rows={4}
              placeholder="Write the full message for approved members"
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
              <Input
                label="Time"
                placeholder="10:00 AM"
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
              />
              <Input
                label="Venue"
                placeholder="Samaj Bhavan, Akola"
                value={form.venue}
                onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Publish date"
                type="date"
                value={form.publishDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, publishDate: e.target.value }))
                }
              />
              <Input
                label="Expiry date (auto-archive)"
                type="date"
                value={form.expiryDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, expiryDate: e.target.value }))
                }
              />
              <Input
                label="Photo URL (Optional)"
                placeholder="/images/gallery-diwali.jpg"
                value={form.photoUrl}
                onChange={(e) =>
                  setForm((f) => ({ ...f, photoUrl: e.target.value }))
                }
              />
            </div>

            {error ? (
              <p className="text-[14px] font-medium text-danger" role="alert">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                leftIcon={<Eye className="h-4 w-4" />}
                onClick={() => openPreview("published")}
              >
                Preview & publish
              </Button>
              <Button
                variant="outline"
                leftIcon={<Calendar className="h-4 w-4" />}
                onClick={() => openPreview("scheduled")}
              >
                Schedule
              </Button>
              <Button variant="ghost" onClick={() => openPreview("draft")}>
                Save draft
              </Button>
            </div>
          </Card>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-6 border-b border-border text-[14px]">
              {[
                { id: "published", label: `Published (${publishedList.length})` },
                { id: "scheduled", label: `Scheduled / Drafts (${scheduledList.length})` },
                { id: "archive", label: `Archive (${archivedList.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`-mb-px min-h-[44px] border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
                    tab === t.id
                      ? "border-primary text-primary"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {currentList.length === 0 ? (
              <EmptyState
                title={`No ${tab} items`}
                description="Use Create post to publish an announcement, event, or Shok Sandesh."
                actionLabel="Create post"
                onAction={openCreate}
              />
            ) : (
              <Card className="divide-y divide-border overflow-hidden">
                {currentList.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-6 py-4"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[16px] font-semibold text-ink">
                          {post.title}
                        </p>
                        <Badge
                          variant={
                            post.postType === "announcement"
                              ? "primary"
                              : post.postType === "shok_sandesh"
                              ? "neutral"
                              : "success"
                          }
                        >
                          {TYPE_LABELS[post.postType]}
                        </Badge>
                      </div>
                      <p className="text-[14px] text-muted line-clamp-2">
                        {post.description}
                      </p>
                      <p className="text-[13px] text-muted">
                        {post.date} · {post.time} · {post.venue}
                        {post.expiryDate ? ` · Expires ${post.expiryDate}` : ""}
                      </p>
                      {post.postType === "event" ? (
                        <p className="text-[13px] font-medium text-primary">
                          RSVP: {rsvpCounts[post.id]?.going ?? 0} Going ·{" "}
                          {rsvpCounts[post.id]?.notGoing ?? 0} Not going
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => openEdit(post)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => handleDelete(post.id, post.title)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
