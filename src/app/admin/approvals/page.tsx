"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Phone,
  XCircle,
} from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Textarea,
  TablePagination,
  EmptyState,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import type { ApprovalDetailPayload } from "@/lib/data/approvalDetails";
import { notifyAdminCountsChanged } from "@/lib/data/adminSync";
import {
  approveApplicationById,
  rejectApplicationById,
  subscribeApplications,
  type MembershipApplication,
} from "@/lib/data/membershipApplications";
import type { ApprovalQueueItem } from "@/types/community";

const PAGE_SIZE = 5;

const FILTER_KEYS = [
  "All",
  "Membership",
  "Blood SOS",
  "Business",
  "Matrimonial",
] as const;

type FilterKey = (typeof FILTER_KEYS)[number];

function calcAgeFromDob(dobIso?: string): string {
  if (!dobIso) return "Not provided";
  const birth = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "Not provided";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 0 ? `${age} years` : "Not provided";
}

function val(v?: string | number | null): string {
  if (v === undefined || v === null || String(v).trim() === "") {
    return "Not provided";
  }
  return String(v);
}

function DetailField({
  label,
  value,
  isPhone = false,
}: {
  label: string;
  value?: string | number | null;
  isPhone?: boolean;
}) {
  const display = val(value);
  return (
    <div className="space-y-0.5 min-w-0">
      <p className="text-[12px] font-semibold uppercase text-muted">{label}</p>
      {isPhone && display !== "Not provided" ? (
        <a
          href={`tel:${display.replace(/\s+/g, "")}`}
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:underline"
        >
          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{display}</span>
        </a>
      ) : (
        <p className="text-[14px] font-medium text-ink break-words">{display}</p>
      )}
    </div>
  );
}

function extractCityAndDate(item: ApprovalQueueItem, index: number): {
  city: string;
  date: string;
} {
  const parts = item.meta.split("·").map((p) => p.trim());
  const cityMatch = parts.find((p) =>
    /akola|amravati|nagpur|pune|mumbai|yavatmal|washim/i.test(p)
  );
  const dateMatch = parts.find((p) =>
    /\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{4}-\d{2}-\d{2}/i.test(
      p
    )
  );
  const fallbackDay = Math.max(1, 28 - (index % 14));
  return {
    city: cityMatch || "Akola",
    date: dateMatch || `${fallbackDay} Dec 2026`,
  };
}

export default function AdminApprovalsPage() {
  const [filter, setFilter] = React.useState<FilterKey>("All");
  const [items] = React.useState<ApprovalQueueItem[]>([]);
  const [liveApps, setLiveApps] = React.useState<MembershipApplication[]>([]);

  // Load pending applications from the single authoritative DB query (/api/admin/summary)
  const syncFromDb = React.useCallback(() => {
    fetch("/api/admin/summary", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            pendingApplications?: MembershipApplication[];
          } | null
        ) => {
          if (data?.ok && Array.isArray(data.pendingApplications)) {
            setLiveApps(data.pendingApplications);
          }
        }
      )
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    syncFromDb();
    return subscribeApplications(syncFromDb);
  }, [syncFromDb]);

  const liveQueueItems: ApprovalQueueItem[] = React.useMemo(
    () =>
      liveApps.map((app) => ({
        id: app.id,
        type: "Membership" as const,
        title: app.fullName,
        reference: app.referenceCode,
        meta: `${app.city} · ${app.gotra} gotra · Ref: ${app.localReference}`,
        status: "pending" as const,
      })),
    [liveApps]
  );

  const allPendingItems = React.useMemo(
    () => [...liveQueueItems, ...items],
    [liveQueueItems, items]
  );
  const [page, setPage] = React.useState(1);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [detailsCache, setDetailsCache] = React.useState<
    Record<string, ApprovalDetailPayload>
  >({});
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [detailError, setDetailError] = React.useState<string>("");

  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [rejectError, setRejectError] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    kind: "approved" | "rejected";
    message: string;
  } | null>(null);

  const visibleItems = allPendingItems.filter((it) =>
    filter === "All" ? true : it.type === filter
  );
  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = visibleItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const toggleView = async (item: ApprovalQueueItem) => {
    if (expandedId === item.id) {
      setExpandedId(null);
      setDetailError("");
      return;
    }

    setExpandedId(item.id);
    setDetailError("");
    if (rejectingId === item.id) {
      setRejectingId(null);
      setRejectReason("");
      setRejectError("");
    }

    if (detailsCache[item.id]) return;

    // If this is a live submitted application, read the exact shared record directly
    const liveApp = liveApps.find((a) => a.id === item.id);
    if (liveApp) {
      setDetailsCache((prev) => ({
        ...prev,
        [item.id]: {
          type: "Membership",
          fullProfileHref: `/admin/members/${liveApp.referenceCode}`,
          photoUrl: "/images/committee-meena.jpg",
          fullName: liveApp.fullName,
          fatherName: liveApp.fatherName,
          motherName: liveApp.motherName,
          dob: liveApp.dob,
          gender: liveApp.gender,
          bloodGroup: liveApp.bloodGroup,
          gotra: liveApp.gotra,
          address: liveApp.address,
          landmark: liveApp.landmark,
          city: liveApp.city,
          mobile: liveApp.mobile,
          alternateNumber: liveApp.alternateNumber,
          whatsappNumber: liveApp.whatsappNumber,
          email: liveApp.email,
          familyCount: liveApp.familyCount,
          familyMembers: liveApp.familyMembers.map((m) => ({
            name: m.name,
            relation: m.relation,
            dob: m.dob,
            bloodGroup: m.bloodGroup,
          })),
          localReference: liveApp.localReference,
        },
      }));
      return;
    }

    setLoadingId(item.id);
    try {
      const res = await fetch(`/api/admin/approvals/${encodeURIComponent(item.id)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        detail?: ApprovalDetailPayload;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.detail) {
        setDetailError(
          data.error || "Unable to load applicant details. Check admin permissions."
        );
        return;
      }
      setDetailsCache((prev) => ({ ...prev, [item.id]: data.detail! }));
    } catch {
      setDetailError("Unable to load applicant details right now.");
    } finally {
      setLoadingId(null);
    }
  };

  const removeItemWithFeedback = (
    item: ApprovalQueueItem,
    kind: "approved" | "rejected",
    reason?: string
  ) => {
    // Persist status change on the server store (/data/samaj-db.json)
    // and broadcast immediate refresh to sidebar badge, dashboard KPI & filters.
    if (liveApps.some((a) => a.id === item.id)) {
      void fetch(`/api/admin/approvals/${encodeURIComponent(item.id)}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: kind === "approved" ? "approve" : "reject",
          reason: reason ?? "Needs revision",
        }),
      })
        .then(() => {
          notifyAdminCountsChanged();
        })
        .catch(() => {});
      if (kind === "approved") approveApplicationById(item.id);
      else rejectApplicationById(item.id, reason ?? "Needs revision");
      setLiveApps((prev) => prev.filter((a) => a.id !== item.id));
    }
    notifyAdminCountsChanged();
    if (expandedId === item.id) setExpandedId(null);
    if (rejectingId === item.id) {
      setRejectingId(null);
      setRejectReason("");
      setRejectError("");
    }
    setFeedback({
      kind,
      message:
        kind === "approved"
          ? `Approved ${item.title} (${item.reference}). Next pending request is now shown.`
          : `Rejected ${item.title} (${item.reference})${reason ? ` — Reason: ${reason}` : ""}.`,
    });
  };

  const handleConfirmReject = (item: ApprovalQueueItem) => {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectError("Please enter a reason before rejecting.");
      return;
    }
    removeItemWithFeedback(item, "rejected", trimmed);
  };

  const renderDetailGrid = (detail: ApprovalDetailPayload) => {
    if (detail.type === "Membership") {
      return (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-border bg-tint">
              <Image
                src={detail.photoUrl}
                alt={detail.fullName}
                fill
                sizes="64px"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[17px] font-bold text-ink">{detail.fullName}</p>
              <p className="text-[14px] text-muted">
                {detail.gotra} gotra · {detail.city}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <DetailField label="Full name" value={detail.fullName} />
            <DetailField label="Father's name" value={detail.fatherName} />
            <DetailField label="Mother's name" value={detail.motherName} />
            <DetailField label="Date of birth" value={detail.dob} />
            <DetailField label="Age" value={calcAgeFromDob(detail.dob)} />
            <DetailField label="Gender" value={detail.gender} />
            <DetailField label="Blood group" value={detail.bloodGroup} />
            <DetailField label="Gotra" value={detail.gotra} />
            <DetailField label="City" value={detail.city} />
            <DetailField label="Address" value={detail.address} />
            <DetailField label="Landmark" value={detail.landmark} />
            <DetailField label="Email" value={detail.email} />
            <DetailField label="Mobile" value={detail.mobile} isPhone />
            <DetailField
              label="Alternate number"
              value={detail.alternateNumber}
              isPhone
            />
            <DetailField
              label="WhatsApp number"
              value={detail.whatsappNumber}
              isPhone
            />
            <DetailField
              label="Number of family members"
              value={detail.familyCount}
            />
            <DetailField
              label="Local reference"
              value={detail.localReference}
            />
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-[13px] font-semibold uppercase text-muted">
              Family members ({detail.familyMembers.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {detail.familyMembers.map((fm, i) => (
                <div
                  key={`${fm.name}-${i}`}
                  className="rounded-xl border border-border bg-surface p-3.5 text-[14px] space-y-0.5"
                >
                  <p className="font-semibold text-ink">{fm.name}</p>
                  <p className="text-muted">
                    {fm.relation} · {fm.bloodGroup}
                  </p>
                  <p className="text-[13px] text-muted">DOB: {fm.dob}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (detail.type === "Blood SOS") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <DetailField
            label="Patient blood group"
            value={detail.patientBloodGroup}
          />
          <DetailField label="Units needed" value={detail.units} />
          <DetailField label="Hospital" value={detail.hospital} />
          <DetailField label="City" value={detail.city} />
          <DetailField label="Contact number 1" value={detail.contact1} isPhone />
          <DetailField label="Contact number 2" value={detail.contact2} isPhone />
          <DetailField label="Requester name" value={detail.requesterName} />
          <DetailField label="Requester family" value={detail.requesterFamily} />
        </div>
      );
    }

    if (detail.type === "Business") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <DetailField label="Business name" value={detail.businessName} />
          <DetailField label="Owner" value={detail.ownerName} />
          <DetailField label="Category" value={detail.category} />
          <DetailField label="Address" value={detail.address} />
          <DetailField label="Landmark" value={detail.landmark} />
          <DetailField label="City" value={detail.city} />
          <DetailField
            label="Business number"
            value={detail.businessNumber}
            isPhone
          />
          <DetailField
            label="WhatsApp number"
            value={detail.whatsappNumber}
            isPhone
          />
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <DetailField label="Full name" value={detail.fullName} />
          <DetailField label="Gender" value={detail.gender} />
          <DetailField label="Date of birth" value={detail.dob} />
          <DetailField label="Age" value={calcAgeFromDob(detail.dob)} />
          <DetailField label="Birth place" value={detail.birthPlace} />
          <DetailField label="Gotra" value={detail.gotra} />
          <DetailField label="City" value={detail.city} />
          <DetailField label="Education" value={detail.education} />
          <DetailField label="Occupation" value={detail.occupation} />
          <DetailField label="Current address" value={detail.currentAddress} />
          <DetailField label="Father's name" value={detail.fatherName} />
          <DetailField
            label="Father's occupation"
            value={detail.fatherOccupation}
          />
          <DetailField
            label="Father's mobile"
            value={detail.fatherMobile}
            isPhone
          />
          <DetailField label="Mother's name" value={detail.motherName} />
          <DetailField
            label="Mother's occupation"
            value={detail.motherOccupation}
          />
          <DetailField
            label="Mother's mobile"
            value={detail.motherMobile}
            isPhone
          />
          <DetailField label="Siblings" value={detail.siblings} />
        </div>

        <div className="pt-1">
          <a
            href={detail.biodataUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block"
          >
            <Button
              size="sm"
              variant="outline"
              leftIcon={<FileText className="h-4 w-4" />}
            >
              View PDF biodata
            </Button>
          </a>
        </div>
      </div>
    );
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <Eyebrow>Approval queue</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Approvals
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Review pending membership, Blood SOS, business and matrimonial
            submissions.
          </p>
        </div>

        {feedback ? (
          <div
            role="status"
            className={`flex items-start justify-between gap-3 rounded-2xl border px-5 py-3.5 text-[14px] ${
              feedback.kind === "approved"
                ? "border-[#CEE4D9] bg-success-tint text-success"
                : "border-[#F2CECA] bg-danger-tint text-danger"
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {feedback.kind === "approved" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="shrink-0 font-semibold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {/* Type filters with live counts */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_KEYS.map((key) => {
            const count =
              key === "All"
                ? allPendingItems.length
                : allPendingItems.filter((i) => i.type === key).length;
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFilter(key);
                  setPage(1);
                  setExpandedId(null);
                  setRejectingId(null);
                  setRejectReason("");
                  setRejectError("");
                }}
                className={`min-h-[40px] rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-primary bg-tint text-primary"
                    : "border-border bg-surface text-ink hover:bg-canvas"
                }`}
              >
                {key} · {count}
              </button>
            );
          })}
        </div>

        {visibleItems.length === 0 ? (
          <EmptyState
            title="All caught up"
            description={
              filter === "All"
                ? "There are no pending approval requests right now."
                : `There are no pending ${filter} requests right now.`
            }
            actionLabel={filter !== "All" ? "Show all types" : undefined}
            onAction={
              filter !== "All"
                ? () => {
                    setFilter("All");
                    setPage(1);
                  }
                : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-border px-6 py-4">
                <h2 className="text-[16px] font-bold text-ink">
                  Pending requests
                </h2>
                <span className="text-[14px] text-muted">
                  {visibleItems.length} pending
                </span>
              </div>

              <div className="divide-y divide-border">
                {pagedItems.map((item, idx) => {
                  const globalIdx = (safePage - 1) * PAGE_SIZE + idx;
                  const { city, date } = extractCityAndDate(item, globalIdx);
                  const isExpanded = expandedId === item.id;
                  const isRejecting = rejectingId === item.id;
                  const detail = detailsCache[item.id];

                  return (
                    <div key={item.id} className="bg-surface">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-5 sm:px-6 py-4 hover:bg-canvas/50 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1.5 min-w-0 flex-1">
                          <span className="text-[15px] font-semibold text-ink truncate">
                            {item.title}
                          </span>
                          <Badge variant="primary">{item.type}</Badge>
                          <span className="font-mono text-[13px] text-muted">
                            {item.reference}
                          </span>
                          <span className="text-[14px] text-muted">{city}</span>
                          <span className="text-[14px] text-muted">{date}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void toggleView(item)}
                            rightIcon={
                              isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )
                            }
                          >
                            {isExpanded ? "Hide" : "View"}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              removeItemWithFeedback(item, "approved")
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              if (isRejecting) {
                                setRejectingId(null);
                                setRejectReason("");
                                setRejectError("");
                              } else {
                                setRejectingId(item.id);
                                setRejectReason("");
                                setRejectError("");
                              }
                            }}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>

                      {/* Real submitted applicant details (3-column desktop / 1-column phone) */}
                      {isExpanded ? (
                        <div className="border-t border-border bg-canvas/70 px-5 sm:px-6 py-5 space-y-5">
                          {loadingId === item.id ? (
                            <p className="text-[14px] text-muted">
                              Loading applicant submission...
                            </p>
                          ) : detailError && !detail ? (
                            <p
                              className="text-[14px] font-medium text-danger"
                              role="alert"
                            >
                              {detailError}
                            </p>
                          ) : detail ? (
                            <>
                              {renderDetailGrid(detail)}
                              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                <Link
                                  href={detail.fullProfileHref}
                                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:underline"
                                >
                                  View full profile
                                  <ExternalLink
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </Link>
                                <div className="flex flex-wrap items-center gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      removeItemWithFeedback(item, "approved")
                                    }
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    onClick={() => {
                                      setRejectingId(item.id);
                                      setRejectReason("");
                                      setRejectError("");
                                    }}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              </div>
                            </>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Inline reject confirmation with required reason */}
                      {isRejecting ? (
                        <div className="border-t border-[#F2CECA] bg-danger-tint/45 px-5 sm:px-6 py-4 space-y-3">
                          <p className="text-[14px] font-semibold text-danger">
                            Confirm rejection for {item.title} ({item.reference})
                          </p>
                          <Textarea
                            label="Reason for rejection *"
                            rows={2}
                            placeholder="Explain why this request cannot be approved"
                            value={rejectReason}
                            onChange={(e) => {
                              setRejectReason(e.target.value);
                              if (rejectError) setRejectError("");
                            }}
                            error={rejectError}
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => handleConfirmReject(item)}
                            >
                              Confirm reject
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setRejectingId(null);
                                setRejectReason("");
                                setRejectError("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Card>

            <TablePagination
              summary={`Showing ${pagedItems.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–${(safePage - 1) * PAGE_SIZE + pagedItems.length} of ${visibleItems.length} pending requests`}
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                setExpandedId(null);
                setRejectingId(null);
              }}
            />
          </div>
        )}
      </div>
    </AdminShell>
  );
}
