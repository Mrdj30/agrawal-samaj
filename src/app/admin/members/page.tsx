"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  Eyebrow,
  SearchInput,
  Button,
  Badge,
  Card,
  TablePagination,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";

interface AdminMemberRow {
  id: string;
  memberCode: string;
  familyId: string;
  familyName: string;
  fullName: string;
  relationship: string;
  gotra: string;
  bloodGroup: string;
  status: string;
  email?: string;
}

interface AdminFamilyMemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  relationship: string;
  bloodGroup: string;
  status: string;
  email?: string;
}

interface AdminFamilyRow {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  gotra: string;
  city?: string;
  memberCount: number;
  familyMembers?: AdminFamilyMemberItem[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminMembersPage() {
  const listTopRef = React.useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = React.useState("");
  const [tab, setTab] = React.useState<"all" | "pending" | "families">("all");
  const [pageSize, setPageSize] = React.useState<10 | 20 | 50>(10);
  const [page, setPage] = React.useState(1);

  const [pagedMembers, setPagedMembers] = React.useState<AdminMemberRow[]>([]);
  const [pagedFamilies, setPagedFamilies] = React.useState<AdminFamilyRow[]>([]);
  const [totalMembers, setTotalMembers] = React.useState(0);
  const [totalFamilies, setTotalFamilies] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (query.trim()) params.set("q", query.trim());
      if (tab === "pending") params.set("status", "pending");

      fetch(`/api/data/members?${params.toString()}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              ok?: boolean;
              members?: AdminMemberRow[];
              families?: AdminFamilyRow[];
              totalMembers?: number;
              totalFamilies?: number;
            } | null
          ) => {
            if (data?.ok) {
              setPagedMembers(Array.isArray(data.members) ? data.members : []);
              setPagedFamilies(Array.isArray(data.families) ? data.families : []);
              setTotalMembers(data.totalMembers ?? 0);
              setTotalFamilies(data.totalFamilies ?? 0);
            }
          }
        )
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, query.trim() ? 150 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, pageSize, query, tab]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    setExpandedId(null);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const totalPages = Math.max(1, Math.ceil(totalMembers / pageSize));
  const safePage = Math.min(page, totalPages);

  const familyTotalPages = Math.max(1, Math.ceil(totalFamilies / pageSize));
  const safeFamilyPage = Math.min(page, familyTotalPages);

  return (
    <AdminShell>
      <div className="space-y-6" ref={listTopRef}>
        <div>
          <Eyebrow>Member management</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Members & families
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Manage members, families and imports.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <SearchInput
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search member, family or ID"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label className="inline-flex items-center gap-2 text-[14px] text-muted">
              <span>Show:</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value) as 10 | 20 | 50);
                  setPage(1);
                }}
                className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[14px] font-semibold text-ink focus:border-focus focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
            <Link href="/admin/import">
              <Button variant="outline">Excel import</Button>
            </Link>
            <Link href="/admin/members/new">
              <Button>Add member</Button>
            </Link>
          </div>
        </div>

        {/* Underline tabs */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-border text-[14px]">
          {[
            { id: "all", label: "All members" },
            { id: "pending", label: "Pending approvals" },
            { id: "families", label: "Families" },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id as typeof tab);
                  setPage(1);
                }}
                className={`-mb-px shrink-0 min-h-[44px] border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <p className="py-8 text-center text-[14px] text-muted">
            Loading {tab === "families" ? "families" : "members"}…
          </p>
        ) : tab === "families" ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {pagedFamilies.map((f) => {
                const isOpen = expandedId === f.id;
                const members = f.familyMembers ?? [];
                return (
                  <Card key={f.id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tint text-[13px] font-bold text-primary"
                          aria-hidden="true"
                        >
                          {getInitials(f.familyName)}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[16px] font-semibold text-ink truncate">
                            {f.familyName}
                          </p>
                          <p className="text-[13px] text-muted truncate">
                            {f.familyCode} · Head: {f.headName} · {f.gotra}
                          </p>
                          <p className="text-[12px] text-muted">
                            {f.memberCount}{" "}
                            {f.memberCount === 1 ? "member" : "members"}
                          </p>
                        </div>
                      </div>
                      <Link href={`/directory/${f.id}`} className="shrink-0">
                        <Button size="sm" variant="outline">
                          View
                        </Button>
                      </Link>
                    </div>

                    {isOpen ? (
                      <div className="rounded-xl border border-border bg-canvas p-3 space-y-2">
                        {members.length === 0 ? (
                          <p className="text-[13px] text-muted">
                            No member records found.
                          </p>
                        ) : (
                          <ul className="divide-y divide-border text-[13px]">
                            {members.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-center justify-between gap-2 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-ink truncate">
                                    {m.fullName}
                                  </p>
                                  <p className="text-[12px] text-muted truncate">
                                    {m.memberCode} · {m.relationship} ·{" "}
                                    {m.bloodGroup || "—"}
                                  </p>
                                </div>
                                <Link
                                  href={`/admin/members/${m.memberCode}`}
                                  className="shrink-0"
                                >
                                  <Button size="sm" variant="outline">
                                    Edit
                                  </Button>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : null}

                    <div className="border-t border-border pt-2 flex items-center justify-between">
                      <Button
                        size="sm"
                        variant="ghost"
                        rightIcon={
                          isOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )
                        }
                        onClick={() => setExpandedId(isOpen ? null : f.id)}
                      >
                        {isOpen
                          ? "Hide members"
                          : `Members (${members.length || f.memberCount})`}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>

            <TablePagination
              summary={`Showing ${pagedFamilies.length ? (safeFamilyPage - 1) * pageSize + 1 : 0}–${(safeFamilyPage - 1) * pageSize + pagedFamilies.length} of ${totalFamilies} families`}
              currentPage={safeFamilyPage}
              totalPages={familyTotalPages}
              onPageChange={handlePageChange}
            />
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {pagedMembers.map((m) => {
                const isOpen = expandedId === m.id;
                return (
                  <Card key={m.id} className="p-5 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-[14px] font-bold text-white"
                          aria-hidden="true"
                        >
                          {getInitials(m.fullName)}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <h2 className="text-[16px] font-semibold text-ink break-words">
                            {m.fullName}
                          </h2>
                          <p className="text-[13px] font-mono text-muted">
                            {m.memberCode}
                          </p>
                          <p className="text-[14px] text-muted break-words">
                            {m.familyName}
                          </p>
                          <p className="text-[14px] text-muted break-words">
                            {m.gotra} gotra
                          </p>
                          <p className="text-[13px] text-muted break-all">
                            {m.email ? m.email : "No email"}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          m.status === "approved"
                            ? "success"
                            : m.status === "rejected"
                            ? "danger"
                            : "saffron"
                        }
                      >
                        {m.status === "approved"
                          ? "Approved"
                          : m.status === "rejected"
                          ? "Rejected"
                          : "Pending"}
                      </Badge>
                    </div>

                    {isOpen ? (
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-border bg-canvas p-3.5 text-[13px]">
                        <div className="col-span-2">
                          <dt className="text-muted">Full email</dt>
                          <dd className="font-medium text-ink break-all">
                            {m.email ? m.email : "No email"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Family</dt>
                          <dd className="font-medium text-ink">{m.familyName}</dd>
                        </div>
                        <div>
                          <dt className="text-muted">Gotra</dt>
                          <dd className="font-medium text-ink">{m.gotra}</dd>
                        </div>
                        <div>
                          <dt className="text-muted">Relationship</dt>
                          <dd className="font-medium text-ink">{m.relationship}</dd>
                        </div>
                        <div>
                          <dt className="text-muted">Blood group</dt>
                          <dd className="font-medium text-ink">{m.bloodGroup || "—"}</dd>
                        </div>
                      </dl>
                    ) : null}

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                      <Button
                        size="sm"
                        variant="ghost"
                        rightIcon={
                          isOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )
                        }
                        onClick={() => setExpandedId(isOpen ? null : m.id)}
                      >
                        {isOpen ? "Hide" : "Details"}
                      </Button>
                      <Link
                        href={
                          m.status === "approved"
                            ? `/admin/members/${m.memberCode}`
                            : "/admin/approvals"
                        }
                      >
                        <Button size="sm" variant="outline">
                          {m.status === "approved" ? "Edit" : "Review"}
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>

            <TablePagination
              summary={`Showing ${pagedMembers.length ? (safePage - 1) * pageSize + 1 : 0}–${(safePage - 1) * pageSize + pagedMembers.length} of ${totalMembers} members`}
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}
