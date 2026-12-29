"use client";

import * as React from "react";
import { MessageCircle, Phone } from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
  MobileInput,
  SearchInput,
  Select,
  Textarea,
  EmptyState,
  TablePagination,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import {
  CallButton,
  DirectionsButton,
  WhatsAppButton,
} from "@/components/ui/ActionButtons";
import { LazyOsmLocationPicker, LazyOsmMapView } from "@/components/maps";
import { BUSINESS_LISTINGS } from "@/data/dummy";
import type { BusinessListing } from "@/types/community";

export default function BusinessDirectoryPage() {
  const PAGE_SIZE = 20;
  const PREVIEW_COUNT = 6;
  const [query, setQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [cityFilter, setCityFilter] = React.useState("");
  const [showAll, setShowAll] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<BusinessListing | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [viewingMine, setViewingMine] = React.useState(false);
  const [myBusinesses, setMyBusinesses] = React.useState<BusinessListing[]>([]);
  const [editingBizId, setEditingBizId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [submittedName, setSubmittedName] = React.useState("");

  const loadMyBusinesses = React.useCallback(() => {
    fetch("/api/data/my-businesses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; businesses?: BusinessListing[] } | null) => {
        if (data?.ok && Array.isArray(data.businesses)) {
          setMyBusinesses(data.businesses);
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (viewingMine) loadMyBusinesses();
  }, [viewingMine, loadMyBusinesses]);

  const [bizName, setBizName] = React.useState("");
  const [bizCategory, setBizCategory] = React.useState("Retail & textiles");
  const [bizCustomCategory, setBizCustomCategory] = React.useState("");
  const [bizPhone, setBizPhone] = React.useState("");
  const [bizWhatsappSame, setBizWhatsappSame] = React.useState(true);
  const [bizWhatsapp, setBizWhatsapp] = React.useState("");
  const [bizAddress, setBizAddress] = React.useState("");
  const [bizLandmark, setBizLandmark] = React.useState("");
  const [bizDesc, setBizDesc] = React.useState("");
  const [bizCoords, setBizCoords] = React.useState<{
    latitude?: number;
    longitude?: number;
  }>({});
  const [bizSaving, setBizSaving] = React.useState(false);
  const [bizError, setBizError] = React.useState("");

  const categories = Array.from(
    new Set([...BUSINESS_LISTINGS.map((b) => b.category), "Other"])
  );
  const cities = Array.from(new Set(BUSINESS_LISTINGS.map((b) => b.city)));

  const filtered = BUSINESS_LISTINGS.filter((biz) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      biz.name.toLowerCase().includes(q) ||
      biz.description.toLowerCase().includes(q) ||
      biz.category.toLowerCase().includes(q);
    const matchesCat = !categoryFilter || biz.category === categoryFilter;
    const matchesCity = !cityFilter || biz.city === cityFilter;
    return matchesQ && matchesCat && matchesCity;
  });

  const hasActiveFilter = Boolean(query.trim() || categoryFilter || cityFilter);
  const isExpanded = showAll || hasActiveFilter;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedBusinesses = isExpanded
    ? filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
    : filtered.slice(0, PREVIEW_COUNT);

  if (adding) {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[640px]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <Eyebrow>Business / New listing</Eyebrow>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
                Add my business
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                Choose the business phone number that approved members can see.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
              ← Back
            </Button>
          </div>

          <Card className="p-6 sm:p-7">
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (bizSaving) return;
                setBizSaving(true);
                setBizError("");
                try {
                  const finalCat =
                    bizCategory === "Other" ? bizCustomCategory.trim() : bizCategory;
                  const res = await fetch("/api/data/my-businesses", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      id: editingBizId ?? undefined,
                      name: bizName.trim(),
                      category: finalCat,
                      address: bizAddress.trim(),
                      landmark: bizLandmark.trim(),
                      businessPhone: bizPhone.trim(),
                      whatsappNumber: (bizWhatsappSame ? bizPhone : bizWhatsapp).trim(),
                      description: bizDesc.trim(),
                      latitude: bizCoords.latitude ?? null,
                      longitude: bizCoords.longitude ?? null,
                    }),
                  });
                  const data = (await res.json().catch(() => null)) as {
                    ok?: boolean;
                    error?: string;
                  } | null;
                  if (!res.ok || !data?.ok) {
                    setBizError(
                      data?.error ?? "Could not save business. Check details and try again."
                    );
                    return;
                  }
                  setSubmittedName(bizName.trim() || "Your business");
                  setEditingBizId(null);
                  setAdding(false);
                  setViewingMine(true);
                  loadMyBusinesses();
                } catch {
                  setBizError("Cannot reach server. Please check your connection and try again.");
                } finally {
                  setBizSaving(false);
                }
              }}
            >
              <Input
                label="Business name"
                placeholder="e.g. Goyal Textiles"
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                required
              />
              <Select
                label="Occupation / category *"
                value={bizCategory}
                onChange={(e) => setBizCategory(e.target.value)}
                options={categories.map((c) => ({ label: c, value: c }))}
              />
              {bizCategory === "Other" ? (
                <Input
                  label="Enter your category *"
                  placeholder="e.g. Catering, Transport, Solar"
                  value={bizCustomCategory}
                  onChange={(e) => setBizCustomCategory(e.target.value)}
                  required
                />
              ) : null}
              <Input
                label="Address *"
                placeholder="Enter business address"
                value={bizAddress}
                onChange={(e) => setBizAddress(e.target.value)}
                required
              />
              <Input
                label="Landmark"
                placeholder="e.g. Near Samaj Bhavan"
                value={bizLandmark}
                onChange={(e) => setBizLandmark(e.target.value)}
              />
              <MobileInput
                label="Business number *"
                placeholder="Public to approved members"
                value={bizPhone}
                onChange={(e) => {
                  const val = e.target.value;
                  setBizPhone(val);
                  if (bizWhatsappSame) setBizWhatsapp(val);
                }}
                hint="Submitted listings require admin approval before appearing in the directory."
                required
              />
              <div className="space-y-2">
                <MobileInput
                  label="Business WhatsApp number"
                  placeholder="WhatsApp contact number"
                  value={bizWhatsappSame ? bizPhone : bizWhatsapp}
                  onChange={(e) => setBizWhatsapp(e.target.value)}
                  disabled={bizWhatsappSame}
                />
                <label className="flex items-center gap-2 text-[14px] text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bizWhatsappSame}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setBizWhatsappSame(checked);
                      if (checked) setBizWhatsapp(bizPhone);
                    }}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Same as business number</span>
                </label>
              </div>
              <Textarea
                label="Description"
                placeholder="Describe your products or services"
                rows={3}
                value={bizDesc}
                onChange={(e) => setBizDesc(e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="text-[14px] font-semibold text-ink">
                  Business map location (optional)
                </label>
                <p className="text-[13px] text-muted">
                  Search your address, tap or drag the pin, or use your current
                  location. Shown only on your business listing.
                </p>
                <LazyOsmLocationPicker
                  mode="business"
                  latitude={bizCoords.latitude}
                  longitude={bizCoords.longitude}
                  defaultQuery={bizAddress}
                  onChange={(picked) => {
                    setBizCoords({
                      latitude: picked.latitude,
                      longitude: picked.longitude,
                    });
                    if (picked.address) setBizAddress(picked.address);
                  }}
                />
              </div>
              {bizError ? (
                <p
                  role="alert"
                  className="rounded-[10px] border border-danger-border bg-danger-tint px-3.5 py-2.5 text-[14px] font-medium text-danger"
                >
                  {bizError}
                </p>
              ) : null}
              <div className="pt-2">
                <Button type="submit" isLoading={bizSaving}>
                  {bizSaving ? "Submitting…" : "Submit for approval"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </MemberShell>
    );
  }

  if (selected) {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[680px]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <Eyebrow>Business / Listing</Eyebrow>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
                {selected.name}
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                {selected.category} · {selected.city} · Verified member business
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelected(null)}
            >
              ← Back to directory
            </Button>
          </div>

          <Card className="p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="text-[18px] font-bold text-ink">About</h2>
              <p className="mt-1.5 text-[14px] text-muted leading-relaxed">
                {selected.description}
              </p>
            </div>

            <div className="divide-y divide-border border-t border-b border-border text-[14px]">
              <div className="py-3.5">
                <p className="font-semibold text-ink">Business phone</p>
                <p className="text-muted">
                  {selected.businessPhone} · Visible to approved members
                </p>
              </div>
              <div className="py-3.5">
                <p className="font-semibold text-ink">Hours</p>
                <p className="text-muted">{selected.hours}</p>
              </div>
              <div className="py-3.5">
                <p className="font-semibold text-ink">Address</p>
                <p className="text-muted">{selected.address}</p>
              </div>
            </div>

            <LazyOsmMapView
              title={selected.name}
              address={`${selected.address}, ${selected.city}`}
              latitude={selected.latitude}
              longitude={selected.longitude}
              height={200}
              showDirectionsButton={false}
            />

            <div className="flex flex-wrap items-center gap-3">
              <CallButton phone={selected.businessPhone} size="md" />
              <WhatsAppButton
                phone={selected.businessPhone}
                message={`Namaskar, I found ${selected.name} on the Akola Agrawal Samaj directory.`}
                size="md"
              />
              <DirectionsButton
                destination={`${selected.name}, ${selected.address}, ${selected.city}`}
                size="md"
              />
            </div>
          </Card>
        </div>
      </MemberShell>
    );
  }

  if (viewingMine) {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[820px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Business / My listings</Eyebrow>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
                My businesses
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                Editing name or category sends the listing back for admin approval.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => {
                  setEditingBizId(null);
                  setViewingMine(false);
                  setAdding(true);
                }}
              >
                Add my business
              </Button>
              <Button
                variant="outline"
                onClick={() => setViewingMine(false)}
              >
                ← Back to directory
              </Button>
            </div>
          </div>

          {myBusinesses.length === 0 ? (
            <EmptyState
              title="No businesses yet"
              description="Add your business to get listed."
              actionLabel="Add my business"
              onAction={() => {
                setViewingMine(false);
                setAdding(true);
              }}
            />
          ) : (
            <Card className="divide-y divide-border overflow-hidden">
              {myBusinesses.map((biz) => (
                <div
                  key={biz.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[16px] font-semibold text-ink">
                        {biz.name}
                      </p>
                      <Badge
                        variant={
                          biz.status === "approved"
                            ? "success"
                            : biz.status === "rejected"
                            ? "danger"
                            : "saffron"
                        }
                      >
                        {biz.status === "approved"
                          ? "Approved"
                          : biz.status === "rejected"
                          ? "Rejected"
                          : "Pending approval"}
                      </Badge>
                    </div>
                    <p className="text-[14px] text-muted">
                      {biz.category} · {biz.businessPhone}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingBizId(biz.id);
                        setBizName(biz.name);
                        setBizCategory(
                          categories.includes(biz.category) ? biz.category : "Other"
                        );
                        setBizCustomCategory(
                          categories.includes(biz.category) ? "" : biz.category
                        );
                        setBizAddress(biz.address);
                        setBizPhone(biz.businessPhone);
                        setBizDesc(biz.description);
                        setViewingMine(false);
                        setAdding(true);
                      }}
                    >
                      Edit
                    </Button>
                    {confirmDeleteId === biz.id ? (
                      <>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={async () => {
                            await fetch(
                              `/api/data/my-businesses?id=${encodeURIComponent(biz.id)}`,
                              { method: "DELETE" }
                            );
                            setConfirmDeleteId(null);
                            loadMyBusinesses();
                          }}
                        >
                          Confirm delete
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(biz.id)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </MemberShell>
    );
  }

  return (
    <MemberShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>Business</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Business directory
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Member-owned businesses.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setViewingMine(true)}
            >
              View my business
            </Button>
            <Button
              onClick={() => {
                setEditingBizId(null);
                setAdding(true);
              }}
            >
              Add my business
            </Button>
          </div>
        </div>

        {submittedName ? (
          <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-3.5 text-[14px] text-ink">
            <strong className="font-semibold text-success">
              Submitted for approval:
            </strong>{" "}
            {submittedName} is now in the admin approval queue.
          </div>
        ) : null}

        <div className="space-y-3">
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or service"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-full border border-border bg-surface px-4 text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Category: All</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by location"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-full border border-border bg-surface px-4 text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Location: All</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No businesses found"
            description="Clear filters or try another keyword."
            actionLabel="Clear filters"
            onAction={() => {
              setQuery("");
              setCategoryFilter("");
              setCityFilter("");
              setPage(1);
            }}
          />
        ) : (
          <>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted">
              <p>
                Showing {pagedBusinesses.length} of {filtered.length} businesses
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {pagedBusinesses.map((biz) => (
                <button
                  key={biz.id}
                  type="button"
                  onClick={() => setSelected(biz)}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 text-left transition-colors hover:border-primary/40 hover:bg-canvas active:scale-[0.99] cursor-pointer"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[17px] font-semibold text-ink line-clamp-1">
                        {biz.name}
                      </h2>
                      <Badge variant="success">Verified</Badge>
                    </div>
                    <p className="text-[14px] font-medium text-primary">
                      {biz.category}
                    </p>
                    <p className="text-[14px] text-muted line-clamp-2">
                      {biz.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-[14px] text-muted">
                    <span className="truncate">{biz.city}</span>
                    <span className="shrink-0 font-semibold text-primary group-hover:underline">
                      View →
                    </span>
                  </div>
                </button>
              ))}
            </div>
            {!isExpanded && filtered.length > PREVIEW_COUNT ? (
              <div className="flex justify-center pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAll(true);
                    setPage(1);
                  }}
                >
                  View all ({filtered.length})
                </Button>
              </div>
            ) : isExpanded && totalPages > 1 ? (
              <TablePagination
                summary={`Showing ${(safePage - 1) * PAGE_SIZE + 1}–${(safePage - 1) * PAGE_SIZE + pagedBusinesses.length} of ${filtered.length} businesses`}
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </div>
    </MemberShell>
  );
}
