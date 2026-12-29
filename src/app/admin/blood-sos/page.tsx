"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Phone,
  XCircle,
} from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Textarea,
  EmptyState,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { CallButton, DirectionsButton } from "@/components/ui/ActionButtons";
import { LazyOsmMapView } from "@/components/maps";
import { notifyAdminCountsChanged } from "@/lib/data/adminSync";
import type { EnrichedAdminBloodSos } from "@/app/api/admin/blood-sos/route";

type TabKey = "pending" | "active" | "fulfilled" | "rejected";

export default function AdminBloodSosPage() {
  const [requests, setRequests] = React.useState<EnrichedAdminBloodSos[]>([]);
  const [counts, setCounts] = React.useState({
    pending: 0,
    active: 0,
    fulfilled: 0,
    rejected: 0,
  });
  const [tab, setTab] = React.useState<TabKey>("pending");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [actionLoadingId, setActionLoadingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState("");
  const [error, setError] = React.useState("");

  const loadData = React.useCallback(() => {
    setLoading(true);
    fetch("/api/admin/blood-sos", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            requests?: EnrichedAdminBloodSos[];
            counts?: typeof counts;
          } | null
        ) => {
          if (data?.ok) {
            setRequests(Array.isArray(data.requests) ? data.requests : []);
            if (data.counts) setCounts(data.counts);
          }
        }
      )
      .catch(() => setError("Could not load Blood SOS requests."))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (
    id: string,
    action: "approve" | "reject" | "fulfill",
    reason?: string
  ) => {
    if (action === "reject" && !(reason ?? "").trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setActionLoadingId(id);
    setError("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/blood-sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, reason }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        requests?: EnrichedAdminBloodSos[];
        counts?: typeof counts;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Action failed.");
        return;
      }
      if (Array.isArray(data.requests)) setRequests(data.requests);
      if (data.counts) setCounts(data.counts);
      setRejectingId(null);
      setRejectReason("");
      setFeedback(data.message ?? "Updated.");
      notifyAdminCountsChanged();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const filtered = requests.filter((r) => {
    if (tab === "pending") return r.status === "pending";
    if (tab === "active") return r.status === "matching";
    if (tab === "fulfilled") return r.status === "fulfilled";
    return r.status === "rejected";
  });

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "active", label: "Active", count: counts.active },
    { key: "fulfilled", label: "Fulfilled", count: counts.fulfilled },
    { key: "rejected", label: "Rejected", count: counts.rejected },
  ];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <Eyebrow>Emergency coordination</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Blood SOS
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Review blood requests, matching donors, and family head contacts.
          </p>
        </div>

        {/* Status Tabs */}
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
            Loading Blood SOS requests…
          </p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={`No ${tab} requests`}
            description="Requests matching this status will appear here."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((req) => {
              const isOpen = expandedId === req.id;
              const isRejecting = rejectingId === req.id;
              const isBusy = actionLoadingId === req.id;
              const mapsDest =
                typeof req.latitude === "number" &&
                typeof req.longitude === "number"
                  ? `${req.latitude},${req.longitude}`
                  : `${req.hospital}, ${req.hospitalAddress || req.city}`;

              return (
                <Card key={req.id} className="overflow-hidden">
                  <div className="p-5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex rounded-full bg-tint px-3 py-0.5 text-[14px] font-bold text-primary">
                            {req.bloodGroup}
                          </span>
                          <span className="text-[16px] font-semibold text-ink">
                            {req.unitsNeeded}{" "}
                            {req.unitsNeeded === 1 ? "unit" : "units"} ·{" "}
                            {req.hospital}
                          </span>
                          <Badge
                            variant={
                              req.status === "fulfilled"
                                ? "success"
                                : req.status === "rejected"
                                ? "danger"
                                : req.status === "pending"
                                ? "saffron"
                                : "primary"
                            }
                          >
                            {req.status === "matching"
                              ? "Active"
                              : req.status.charAt(0).toUpperCase() +
                                req.status.slice(1)}
                          </Badge>
                        </div>

                        <p className="text-[14px] text-muted">
                          {req.sosCode} · {req.city} · Requester:{" "}
                          {req.requesterName || "Registered member"} ·{" "}
                          {req.requestedAt}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-[14px] text-ink">
                          {req.contact1 ? (
                            <a
                              href={`tel:${req.contact1.replace(/\s+/g, "")}`}
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              {req.contact1}
                            </a>
                          ) : null}
                          {req.contact2 ? (
                            <a
                              href={`tel:${req.contact2.replace(/\s+/g, "")}`}
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              {req.contact2}
                            </a>
                          ) : null}
                        </div>

                        {req.status === "rejected" && req.rejectionReason ? (
                          <p className="text-[13px] font-medium text-danger">
                            Reason: {req.rejectionReason}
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
                          onClick={() => setExpandedId(isOpen ? null : req.id)}
                        >
                          View
                        </Button>
                        <DirectionsButton destination={mapsDest} label="Get directions" />
                        {req.status === "pending" ? (
                          <>
                            <Button
                              size="sm"
                              isLoading={isBusy}
                              leftIcon={<CheckCircle2 className="h-4 w-4" />}
                              onClick={() => handleAction(req.id, "approve")}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              leftIcon={<XCircle className="h-4 w-4" />}
                              onClick={() => {
                                setRejectingId(req.id);
                                setRejectReason("");
                              }}
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}
                        {req.status === "matching" ? (
                          <Button
                            size="sm"
                            isLoading={isBusy}
                            leftIcon={<CheckCircle2 className="h-4 w-4" />}
                            onClick={() => handleAction(req.id, "fulfill")}
                          >
                            Mark fulfilled
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {isRejecting ? (
                      <div className="rounded-xl border border-danger-border bg-danger-tint/40 p-4 space-y-3">
                        <Textarea
                          label="Rejection reason *"
                          placeholder="Explain why this request is rejected"
                          rows={2}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            isLoading={isBusy}
                            onClick={() =>
                              handleAction(req.id, "reject", rejectReason)
                            }
                          >
                            Confirm reject
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {isOpen ? (
                    <div className="border-t border-border bg-canvas/60 p-5 space-y-5">
                      {/* Matching members vs Consented available donors */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-xl border border-border bg-surface p-4">
                          <p className="text-[13px] font-medium text-muted">
                            Matching members ({req.bloodGroup}, {req.city})
                          </p>
                          <p className="mt-1 text-[26px] font-bold text-ink tabular-nums">
                            {req.matchingMembersCount}
                          </p>
                        </div>
                        <div className="rounded-xl border border-success-border bg-success-tint p-4">
                          <p className="text-[13px] font-medium text-success">
                            Consented & available donors
                          </p>
                          <p className="mt-1 text-[26px] font-bold text-success tabular-nums">
                            {req.consentedAvailableDonorsCount}
                          </p>
                        </div>
                      </div>

                      {/* Hospital map (hidden until pinned) + directions */}
                      <LazyOsmMapView
                        title={req.hospital}
                        address={req.hospitalAddress || `${req.hospital}, ${req.city}`}
                        latitude={req.latitude}
                        longitude={req.longitude}
                        height={180}
                      />

                      {/* Family head contacts */}
                      <div className="space-y-2.5">
                        <h3 className="text-[15px] font-bold text-ink">
                          Family head contacts ({req.familyHeadContacts.length})
                        </h3>
                        {req.familyHeadContacts.length === 0 ? (
                          <p className="text-[14px] text-muted">
                            No matching families found in {req.city}.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {req.familyHeadContacts.slice(0, 8).map((fh) => (
                              <div
                                key={fh.familyId}
                                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-[14px] font-semibold text-ink truncate">
                                    {fh.familyName} · {fh.headName}
                                  </p>
                                  <p className="text-[13px] text-muted">
                                    {req.bloodGroup}: {fh.groupCount} · Available:{" "}
                                    {fh.availableDonorCount}
                                  </p>
                                </div>
                                {fh.headContact ? (
                                  <CallButton
                                    phone={fh.headContact}
                                    label="Call"
                                    size="sm"
                                  />
                                ) : null}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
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
