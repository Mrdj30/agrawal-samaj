"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  Eyebrow,
  SearchInput,
  NoticeBanner,
  TableContainer,
  DataTable,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TablePagination,
  EmptyState,
  LoadingState,
  Button,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { GOTRA_OPTIONS, BLOOD_GROUP_OPTIONS } from "@/data/siteConstants";

interface DirectoryFamilyMemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  relationship: string;
  bloodGroup: string;
  status: string;
}

interface DirectoryFamilyItem {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  gotra: string;
  city: string;
  memberCount: number;
  bloodGroups: string[];
  bloodGroupCounts?: Record<string, number>;
  designatedContact?: string;
  familyMembers?: DirectoryFamilyMemberItem[];
}

export default function DirectoryPage() {
  const listTopRef = React.useRef<HTMLDivElement | null>(null);
  const [pageSize, setPageSize] = React.useState<10 | 20 | 50>(10);
  const PREVIEW_COUNT = 6;
  const [query, setQuery] = React.useState("");
  const [gotraFilter, setGotraFilter] = React.useState("");
  const [surnameFilter, setSurnameFilter] = React.useState("");
  const [bloodFilter, setBloodFilter] = React.useState("");
  const [showAll, setShowAll] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [expandedFamilyId, setExpandedFamilyId] = React.useState<string | null>(null);
  const [familiesList, setFamiliesList] = React.useState<DirectoryFamilyItem[]>([]);
  const [surnameOptions, setSurnameOptions] = React.useState<string[]>([]);
  const [totalFamilies, setTotalFamilies] = React.useState(0);
  const [dbTotalFamilies, setDbTotalFamilies] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const cacheRef = React.useRef<
    Map<
      string,
      {
        ts: number;
        families: DirectoryFamilyItem[];
        totalFamilies: number;
        dbTotalFamilies: number;
        surnameOptions?: string[];
      }
    >
  >(new Map());

  const hasActiveFilter = Boolean(
    query.trim() || gotraFilter || surnameFilter || bloodFilter
  );
  const isExpanded = showAll || hasActiveFilter;
  const effectiveLimit = isExpanded ? pageSize : PREVIEW_COUNT;
  const effectivePage = isExpanded ? page : 1;

  // Fetch only the current page (6 preview or 10/20/50 paginated) with server-side search/filters + 60s cache
  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(effectivePage),
      limit: String(effectiveLimit),
    });
    if (query.trim()) params.set("q", query.trim());
    if (gotraFilter) params.set("gotra", gotraFilter);
    if (surnameFilter) params.set("surname", surnameFilter);
    if (bloodFilter) params.set("blood", bloodFilter);
    const cacheKey = params.toString();

    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.ts < 60_000) {
      setFamiliesList(cached.families);
      setTotalFamilies(cached.totalFamilies);
      setDbTotalFamilies(cached.dbTotalFamilies);
      if (cached.surnameOptions?.length) setSurnameOptions(cached.surnameOptions);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/data/members?${cacheKey}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              ok?: boolean;
              families?: DirectoryFamilyItem[];
              surnameOptions?: string[];
              totalFamilies?: number;
              dbTotalFamilies?: number;
            } | null
          ) => {
            if (data?.ok && Array.isArray(data.families)) {
              const total = data.totalFamilies ?? data.families.length;
              const dbTotal = data.dbTotalFamilies ?? data.families.length;
              cacheRef.current.set(cacheKey, {
                ts: Date.now(),
                families: data.families,
                totalFamilies: total,
                dbTotalFamilies: dbTotal,
                surnameOptions: data.surnameOptions,
              });
              setFamiliesList(data.families);
              setTotalFamilies(total);
              setDbTotalFamilies(dbTotal);
              if (Array.isArray(data.surnameOptions) && data.surnameOptions.length > 0) {
                setSurnameOptions(data.surnameOptions);
              }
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
  }, [effectivePage, effectiveLimit, query, gotraFilter, surnameFilter, bloodFilter]);

  const countBloodGroup = (fam: DirectoryFamilyItem, bg: string): number => {
    if (!bg) return 0;
    const fromCounts = fam.bloodGroupCounts?.[bg];
    if (typeof fromCounts === "number") return fromCounts;
    return fam.bloodGroups.includes(bg) ? 1 : 0;
  };

  const totalPages = Math.max(1, Math.ceil(totalFamilies / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFamilies = familiesList;

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearFilters = () => {
    setQuery("");
    setGotraFilter("");
    setSurnameFilter("");
    setBloodFilter("");
    setPage(1);
  };

  return (
    <MemberShell>
      <div className="space-y-6" ref={listTopRef}>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>Directory</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Family directory
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Search by family, gotra or blood group.
            </p>
          </div>
        </div>

        {/* Search & filters */}
        <div className="space-y-3">
          <SearchInput
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search family or head name"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by gotra"
              value={gotraFilter}
              onChange={(e) => {
                setGotraFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 sm:h-9 rounded-full border border-border bg-surface px-4 text-[16px] sm:text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Gotra: All</option>
              {GOTRA_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by surname"
              value={surnameFilter}
              onChange={(e) => {
                setSurnameFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 sm:h-9 rounded-full border border-border bg-surface px-4 text-[16px] sm:text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Surname: All</option>
              {surnameOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by blood group"
              value={bloodFilter}
              onChange={(e) => {
                setBloodFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 sm:h-9 rounded-full border border-border bg-surface px-4 text-[16px] sm:text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Blood group: All</option>
              {BLOOD_GROUP_OPTIONS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-[14px] text-muted sm:ml-auto">
              <span>Show:</span>
              <select
                aria-label="Families per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value) as 10 | 20 | 50);
                  setShowAll(true);
                  setPage(1);
                }}
                className="min-h-[44px] sm:min-h-0 sm:h-9 rounded-full border border-border bg-surface px-3 text-[14px] font-semibold text-ink focus:border-focus focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
          </div>
        </div>

        <NoticeBanner
          title="Member privacy"
          description="Only family-head and business numbers are visible to approved members."
        />

        {loading ? (
          <LoadingState label="Loading families..." rows={5} />
        ) : pagedFamilies.length === 0 ? (
          <EmptyState
            title="No families found"
            description="Clear filters or try another name."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted">
              <p>
                <strong className="font-semibold text-ink">
                  {dbTotalFamilies} families
                </strong>{" "}
                · Showing {pagedFamilies.length} of {totalFamilies} matching
              </p>
              {showAll && !hasActiveFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowAll(false);
                    setPage(1);
                  }}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Show 6 only
                </button>
              ) : null}
            </div>

            {/* Compact 3-column desktop / 2-column tablet / 1-column phone card grid with member dropdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
              {pagedFamilies.map((fam) => {
                const bgCount = bloodFilter ? countBloodGroup(fam, bloodFilter) : 0;
                const isOpen = expandedFamilyId === fam.id;
                const members = fam.familyMembers ?? [];
                return (
                  <div
                    key={fam.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/40"
                  >
                    <Link
                      href={`/directory/${fam.id}`}
                      className="space-y-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-[16px] font-semibold text-ink truncate">
                          {fam.familyName}
                        </h2>
                        <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                          {bloodFilter
                            ? `${bloodFilter}: ${bgCount}`
                            : `${fam.memberCount}`}
                        </span>
                      </div>
                      <p className="text-[13px] text-muted truncate">
                        Head: {fam.headName}
                      </p>
                      <p className="text-[13px] text-muted truncate">
                        {fam.gotra} gotra · {fam.city}
                      </p>
                    </Link>

                    {isOpen ? (
                      <div className="rounded-xl border border-border bg-canvas p-3 space-y-2">
                        <p className="text-[12px] font-semibold uppercase text-muted">
                          Members ({members.length || fam.memberCount})
                        </p>
                        {members.length === 0 ? (
                          <p className="text-[13px] text-muted">
                            No member details available.
                          </p>
                        ) : (
                          <ul className="divide-y divide-border text-[13px]">
                            {members.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-center justify-between gap-2 py-1.5"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-ink truncate">
                                    {m.fullName}
                                  </p>
                                  <p className="text-[12px] text-muted truncate">
                                    {m.relationship}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-[12px] font-semibold text-primary">
                                  {m.bloodGroup || "—"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-[13px]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFamilyId(isOpen ? null : fam.id)
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {isOpen ? "Hide members" : `Members (${members.length || fam.memberCount})`}
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <Link
                        href={`/directory/${fam.id}`}
                        className="shrink-0 font-semibold text-muted hover:text-primary hover:underline"
                      >
                        View →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {!isExpanded && totalFamilies > PREVIEW_COUNT ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAll(true);
                    setPage(1);
                  }}
                >
                  View all ({totalFamilies})
                </Button>
              </div>
            ) : isExpanded && totalPages > 1 ? (
              <TablePagination
                summary={`Showing ${pagedFamilies.length ? (safePage - 1) * pageSize + 1 : 0}–${(safePage - 1) * pageSize + pagedFamilies.length} of ${totalFamilies} families`}
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            ) : null}
          </div>
        )}
      </div>
    </MemberShell>
  );
}
