"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Phone,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
  Textarea,
  EmptyState,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { CallButton, WhatsAppButton } from "@/components/ui/ActionButtons";
import { LazyGoogleMapView } from "@/components/maps";
import { notifyAdminCountsChanged } from "@/lib/data/adminSync";
import type { BusinessListing } from "@/types/community";

type AdminBiz = BusinessListing & {
  whatsappNumber?: string;
  rejectionReason?: string;
};

type TabKey = "pending" | "approved" | "rejected";

export default function AdminBusinessPage() {
  const [businesses, setBusinesses] = React.useState<AdminBiz[]>([]);
  const [counts, setCounts] = React.useState({ pending: 0, approved: 0, rejected: 0 });
  const [tab, setTab] = React.useState<TabKey>("pending");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [removingId, setRemovingId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState({
    name: "",
    ownerName: "",
    category: "",
    address: "",
    city: "",
    businessPhone: "",
    whatsappNumber: "",
  });
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState("");
  const [error, setError] = React.useState("");

  const load = React.useCallback(() => {
    setLoading(true);
    fetch("/api/admin/businesses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            businesses?: AdminBiz[];
            counts?: typeof counts;
          } | null
        ) => {
          if (data?.ok) {
            setBusinesses(Array.isArray(data.businesses) ? data.businesses : []);
            if (data.counts) setCounts(data.counts);
          }
        }
      )
      .catch(() => setError("Could not load business listings."))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const act = async (
    id: string,
    action: "approve" | "reject" | "edit" | "delete",
    extra?: { reason?: string; patch?: typeof editDraft }
  ) => {
    if (action === "reject" && !(extra?.reason ?? "").trim()) {
      setError("Rejection reason is required.");
      return;
    }
    setBusyId(id);
    setError("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, ...extra }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        businesses?: AdminBiz[];
        counts?: typeof counts;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Action failed.");
        return;
      }
      if (Array.isArray(data.businesses)) setBusinesses(data.businesses);
      if (data.counts) setCounts(data.counts);
      setRejectingId(null);
      setRejectReason("");
      setRemovingId(null);
      setEditingId(null);
      setFeedback(data.message ?? "Updated.");
      notifyAdminCountsChanged();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = businesses.filter((b) => b.status === tab);
  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "approved", label: "Approved", count: counts.approved },
    { key: "rejected", label: "Rejected", count: counts.rejected },
  ];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <Eyebrow>Directory moderation</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Business
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Review, approve, edit, or remove member business listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-border text-[14px]">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setExpandedId(null);
                  setRejectingId(null);
                  setEditingId(null);
                  setRemovingId(null);
                }}
                className={`-mb-px inline-flex min-h-[44px] items-center gap-2 border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[12px] font-bold leading-none ${
                    t.key === "pending" && t.count > 0
                      ? "bg-saffron-tint text-warning-text"
                      : "bg-neutral-tint text-muted"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {feedback ? (
          <div className="rounded-xl border border-success-border bg-success-tint px-4 py-3 text-[14px] font-medium text-success">
            {feedback}
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-danger-border bg-danger-tint px-4 py-3 text-[14px] font-medium text-danger"
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="py-8 text-center text-[14px] text-muted">
            Loading business listings…
          </p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={`No ${tab} listings`}
            description="Business listings with this status appear here."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((biz) => {
              const isOpen = expandedId === biz.id;
              const isRejecting = rejectingId === biz.id;
              const isEditing = editingId === biz.id;
              const isRemoving = removingId === biz.id;
              const isBusy = busyId === biz.id;

              return (
                <Card key={biz.id} className="overflow-hidden">
                  <div className="p-5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[16px] font-semibold text-ink">
                            {biz.name}
                          </h2>
                          <Badge
                            variant={
                              biz.status === "approved"
                                ? "success"
                                : biz.status === "rejected"
                                ? "danger"
                                : "saffron"
                            }
                          >
                            {biz.status.charAt(0).toUpperCase() +
                              biz.status.slice(1)}
                          </Badge>
                        </div>
                        <p className="text-[14px] text-muted">
                          Owner: {biz.ownerName || "Member"} · {biz.category} ·{" "}
                          {biz.city}
                        </p>
                        <p className="text-[14px] text-muted">{biz.address}</p>
                        <div className="flex flex-wrap items-center gap-4 text-[14px]">
                          <a
                            href={`tel:${biz.businessPhone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {biz.businessPhone}
                          </a>
                          {biz.whatsappNumber ? (
                            <span className="text-muted">
                              WhatsApp: {biz.whatsappNumber}
                            </span>
                          ) : null}
                        </div>
                        {biz.status === "rejected" && biz.rejectionReason ? (
                          <p className="text-[13px] font-medium text-danger">
                            Reason: {biz.rejectionReason}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          rightIcon={
                            isOpen ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )
                          }
                          onClick={() => setExpandedId(isOpen ? null : biz.id)}
                        >
                          View
                        </Button>
                        {biz.status === "pending" ? (
                          <>
                            <Button
                              size="sm"
                              isLoading={isBusy}
                              leftIcon={<CheckCircle2 className="h-4 w-4" />}
                              onClick={() => act(biz.id, "approve")}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              leftIcon={<XCircle className="h-4 w-4" />}
                              onClick={() => {
                                setRejectingId(biz.id);
                                setRejectReason("");
                              }}
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Pencil className="h-3.5 w-3.5" />}
                          onClick={() => {
                            setEditingId(biz.id);
                            setEditDraft({
                              name: biz.name,
                              ownerName: biz.ownerName ?? "",
                              category: biz.category,
                              address: biz.address,
                              city: biz.city,
                              businessPhone: biz.businessPhone,
                              whatsappNumber: biz.whatsappNumber ?? biz.businessPhone,
                            });
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                          onClick={() => setRemovingId(biz.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>

                    {isRejecting ? (
                      <div className="rounded-xl border border-danger-border bg-danger-tint/40 p-4 space-y-3">
                        <Textarea
                          label="Rejection reason *"
                          rows={2}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Explain why this listing is rejected"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            isLoading={isBusy}
                            onClick={() =>
                              act(biz.id, "reject", { reason: rejectReason })
                            }
                          >
                            Confirm reject
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRejectingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {isRemoving ? (
                      <div className="rounded-xl border border-danger-border bg-danger-tint/40 p-4 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[14px] font-medium text-ink">
                          Remove <strong>{biz.name}</strong> permanently?
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            isLoading={isBusy}
                            onClick={() => act(biz.id, "delete")}
                          >
                            Confirm remove
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRemovingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {isEditing ? (
                      <div className="rounded-xl border border-border bg-canvas p-4 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Business name"
                            value={editDraft.name}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, name: e.target.value }))
                            }
                          />
                          <Input
                            label="Owner name"
                            value={editDraft.ownerName}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                ownerName: e.target.value,
                              }))
                            }
                          />
                          <Input
                            label="Category"
                            value={editDraft.category}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                category: e.target.value,
                              }))
                            }
                          />
                          <Input
                            label="City"
                            value={editDraft.city}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, city: e.target.value }))
                            }
                          />
                          <Input
                            label="Address"
                            value={editDraft.address}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                address: e.target.value,
                              }))
                            }
                          />
                          <Input
                            label="Business phone"
                            value={editDraft.businessPhone}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                businessPhone: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            isLoading={isBusy}
                            onClick={() =>
                              act(biz.id, "edit", { patch: editDraft })
                            }
                          >
                            Save changes
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {isOpen ? (
                    <div className="border-t border-border bg-canvas/60 p-5 space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <CallButton phone={biz.businessPhone} label="Call" />
                        <WhatsAppButton
                          phone={biz.whatsappNumber || biz.businessPhone}
                          label="WhatsApp"
                        />
                      </div>
                      <LazyGoogleMapView
                        title={biz.name}
                        address={`${biz.address}, ${biz.city}`}
                        latitude={biz.latitude}
                        longitude={biz.longitude}
                        height={180}
                      />
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
