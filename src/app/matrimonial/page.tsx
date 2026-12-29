"use client";

import * as React from "react";
import { Check, FileText } from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
  SearchInput,
  Select,
  Textarea,
  NoticeBanner,
  EmptyState,
  TablePagination,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { GOTRA_OPTIONS, MATRIMONIAL_PROFILES } from "@/data/dummy";
import type { MatrimonialProfile } from "@/types/community";

const MAX_PDF_BYTES = 5 * 1024 * 1024;

function getTodayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(n.getDate()).padStart(2, "0")}`;
}

function calcAge(dobIso: string): string {
  if (!dobIso) return "";
  const birth = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "";
  const today = new Date();
  if (birth > today) return "";
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 0 ? String(age) : "";
}

export default function MatrimonialPage() {
  const PAGE_SIZE = 12;
  const PREVIEW_COUNT = 6;
  const todayIso = getTodayIso();
  const [query, setQuery] = React.useState("");
  const [gotraFilter, setGotraFilter] = React.useState("");
  const [cityFilter, setCityFilter] = React.useState("");
  const [showAll, setShowAll] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [view, setView] = React.useState<
    "list" | "detail" | "sent" | "create" | "mine"
  >("list");
  const [confirmDeleteMine, setConfirmDeleteMine] = React.useState(false);
  const [mySubmitted, setMySubmitted] = React.useState(false);
  const [selected, setSelected] = React.useState<MatrimonialProfile | null>(
    null
  );

  // Create profile form state
  const [fullName, setFullName] = React.useState("");
  const [gender, setGender] = React.useState<"male" | "female">("female");
  const [dob, setDob] = React.useState("");
  const [birthPlace, setBirthPlace] = React.useState("");
  const [education, setEducation] = React.useState("");
  const [occupation, setOccupation] = React.useState("");
  const [currentAddress, setCurrentAddress] = React.useState("");
  const [fatherName, setFatherName] = React.useState("");
  const [fatherOccupation, setFatherOccupation] = React.useState("");
  const [fatherMobile, setFatherMobile] = React.useState("");
  const [motherName, setMotherName] = React.useState("");
  const [motherOccupation, setMotherOccupation] = React.useState("");
  const [motherMobile, setMotherMobile] = React.useState("");
  const [siblings, setSiblings] = React.useState("");
  const [parentContacts, setParentContacts] = React.useState<{
    allowed: boolean;
    fatherMobile?: string;
    motherMobile?: string;
  } | null>(null);
  const [biodataFile, setBiodataFile] = React.useState<File | null>(null);
  const [consent, setConsent] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedNotice, setSubmittedNotice] = React.useState(false);

  const computedAge = calcAge(dob);
  const cities = Array.from(new Set(MATRIMONIAL_PROFILES.map((p) => p.city)));

  const filtered = MATRIMONIAL_PROFILES.filter((p) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.displayName.toLowerCase().includes(q) ||
      p.educationOccupation.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q);
    const matchesGotra = !gotraFilter || p.gotra === gotraFilter;
    const matchesCity = !cityFilter || p.city === cityFilter;
    return matchesQ && matchesGotra && matchesCity;
  });

  const hasActiveFilter = Boolean(query.trim() || gotraFilter || cityFilter);
  const isExpanded = showAll || hasActiveFilter;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProfiles = isExpanded
    ? filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
    : filtered.slice(0, PREVIEW_COUNT);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setBiodataFile(null);
      return;
    }
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setFormError("Biodata must be a PDF file only.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setFormError("Biodata PDF must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setFormError("");
    setBiodataFile(file);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!consent) {
      setFormError("Please confirm consent before submitting.");
      return;
    }
    if (!dob || dob > todayIso) {
      setFormError("Enter a valid date of birth (not in the future).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/matrimonial/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          gender,
          dob,
          birthPlace: birthPlace.trim(),
          education: education.trim(),
          occupation: occupation.trim(),
          currentAddress: currentAddress.trim(),
          fatherName: fatherName.trim(),
          fatherOccupation: fatherOccupation.trim(),
          motherName: motherName.trim(),
          motherOccupation: motherOccupation.trim(),
          siblings: siblings.trim(),
          consentGiven: consent,
          biodataFileName: biodataFile?.name,
          biodataMimeType: biodataFile?.type,
          biodataSizeBytes: biodataFile?.size,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFormError(data.error || "Unable to submit profile.");
        return;
      }
      setSubmittedNotice(true);
      setMySubmitted(true);
      setView("mine");
    } catch {
      setFormError("Unable to submit profile right now.");
    } finally {
      setSubmitting(false);
    }
  };

  if (view === "create") {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[740px]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <Eyebrow>Matrimonial</Eyebrow>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
                Create a matrimonial profile
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                Visible only to approved members after admin verification.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setView("list")}>
              ← Back
            </Button>
          </div>

          <Card className="p-6">
            <form className="space-y-4" onSubmit={handleCreateSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name *"
                  placeholder="Enter full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <Select
                  label="Gender *"
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "male" | "female")
                  }
                  options={[
                    { label: "Female", value: "female" },
                    { label: "Male", value: "male" },
                  ]}
                />
                <Input
                  label="Date of birth *"
                  type="date"
                  max={todayIso}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  required
                />
                <Input
                  label="Age (auto-calculated)"
                  value={computedAge ? `${computedAge} years` : "—"}
                  readOnly
                  disabled
                />
                <Input
                  label="Birth place *"
                  placeholder="City / town"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  required
                />
                <Input
                  label="Education *"
                  placeholder="e.g. M.Com, B.Tech"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  required
                />
                <Input
                  label="Occupation *"
                  placeholder="Role / profession"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  required
                />
                <Input
                  label="Brothers' and sisters' names"
                  placeholder="e.g. Rohan Agrawal, Priya Agrawal"
                  value={siblings}
                  onChange={(e) => setSiblings(e.target.value)}
                />
                <Input
                  label="Father's name *"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  required
                />
                <Input
                  label="Father's occupation *"
                  value={fatherOccupation}
                  onChange={(e) => setFatherOccupation(e.target.value)}
                  required
                />
                <Input
                  label="Father's mobile number (Optional)"
                  type="tel"
                  placeholder="Hidden until accepted or admin"
                  value={fatherMobile}
                  onChange={(e) => setFatherMobile(e.target.value)}
                />
                <Input
                  label="Mother's name *"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  required
                />
                <Input
                  label="Mother's occupation *"
                  value={motherOccupation}
                  onChange={(e) => setMotherOccupation(e.target.value)}
                  required
                />
                <Input
                  label="Mother's mobile number (Optional)"
                  type="tel"
                  placeholder="Hidden until accepted or admin"
                  value={motherMobile}
                  onChange={(e) => setMotherMobile(e.target.value)}
                />
              </div>

              <Textarea
                label="Current address *"
                rows={2}
                placeholder="Full current address"
                value={currentAddress}
                onChange={(e) => setCurrentAddress(e.target.value)}
                required
              />

              {/* PDF Biodata upload */}
              <div className="space-y-1.5">
                <label className="text-[14px] font-semibold text-ink">
                  Biodata (PDF only, max 5 MB)
                </label>
                <label className="flex min-h-[56px] items-center justify-between gap-3 rounded-[10px] border border-dashed border-[#D9BFC7] bg-tint/60 px-4 py-3 cursor-pointer hover:bg-tint transition-colors">
                  <span className="flex items-center gap-2.5 text-[14px] text-ink truncate">
                    <FileText
                      className="h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {biodataFile
                      ? `${biodataFile.name} (${(
                          biodataFile.size /
                          (1024 * 1024)
                        ).toFixed(2)} MB)`
                      : "Choose PDF biodata file"}
                  </span>
                  <span className="shrink-0 text-[14px] font-semibold text-primary">
                    Browse
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-[#EBD5DC] bg-tint p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <span className="text-[14px] text-ink leading-[1.5]">
                  <strong className="font-semibold text-primary">
                    Consent required:
                  </strong>{" "}
                  I agree to share this profile with approved Samaj members
                  after admin verification. Personal contact numbers remain
                  private until mutual consent.
                </span>
              </label>

              {formError ? (
                <p className="text-[14px] font-medium text-danger" role="alert">
                  {formError}
                </p>
              ) : null}

              <div className="pt-2">
                <Button type="submit" isLoading={submitting}>
                  Submit profile for verification
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </MemberShell>
    );
  }

  if (view === "sent" && selected) {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[640px]">
          <div>
            <Eyebrow>Matrimonial / Complete</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Contact request sent
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Personal contact details remain private until both members agree.
            </p>
          </div>
          <Card className="p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-success-tint text-success">
              <Check className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-[22px] font-bold text-ink">
              Request sent to {selected.displayName.split(" ")[0]}
            </h2>
            <p className="text-[14px] text-muted">
              You&apos;ll receive a notification if the request is accepted.
            </p>
            <div className="pt-2">
              <Button onClick={() => setView("list")}>Back to profiles</Button>
            </div>
          </Card>
        </div>
      </MemberShell>
    );
  }

  if (view === "detail" && selected) {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[680px]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <Eyebrow>Matrimonial / Profile</Eyebrow>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
                {selected.displayName}
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                Verified profile · {selected.profileCode} · {selected.city},
                Maharashtra
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setView("list")}>
              ← Back to profiles
            </Button>
          </div>

          <Card className="p-6 space-y-5">
            <Badge variant="success" uppercase>
              Verified profile
            </Badge>

            <div className="divide-y divide-border border-t border-b border-border text-[14px]">
              <div className="py-3.5">
                <p className="font-semibold text-ink">Age and gotra</p>
                <p className="text-muted">
                  {selected.age} years · {selected.gotra}
                </p>
              </div>
              {parentContacts?.allowed ? (
                <div className="py-3.5 rounded-xl bg-tint/40 px-4 my-2">
                  <p className="font-semibold text-ink">
                    Parent contact numbers
                  </p>
                  <p className="text-muted">
                    Father: {parentContacts.fatherMobile || "Not provided"} ·
                    Mother: {parentContacts.motherMobile || "Not provided"}
                  </p>
                  <p className="mt-1 text-[13px] text-primary font-medium">
                    Visible only to admins and accepted contact requests.
                  </p>
                </div>
              ) : (
                <div className="py-3.5">
                  <p className="font-semibold text-ink">
                    Parent contact numbers
                  </p>
                  <p className="text-muted">
                    Private — visible only to admins and after your contact
                    request is accepted.
                  </p>
                </div>
              )}
              <div className="py-3.5">
                <p className="font-semibold text-ink">
                  Education and occupation
                </p>
                <p className="text-muted">{selected.educationOccupation}</p>
              </div>
              <div className="py-3.5">
                <p className="font-semibold text-ink">About</p>
                <p className="text-muted leading-[1.6]">{selected.about}</p>
              </div>
            </div>

            <NoticeBanner
              title="Contact is private"
              description="Send a request to share contact details by mutual consent."
            />

            <Button onClick={() => setView("sent")}>Request contact</Button>
          </Card>
        </div>
      </MemberShell>
    );
  }

  if (view === "mine") {
    return (
      <MemberShell>
        <div className="space-y-6 max-w-[760px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Matrimonial / My profile</Eyebrow>
              <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
                My matrimonial profile
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                Only visible to approved members after admin verification.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => setView("create")}>
                {mySubmitted ? "Edit profile" : "Create my profile"}
              </Button>
              <Button variant="outline" onClick={() => setView("list")}>
                ← Back to directory
              </Button>
            </div>
          </div>

          {!mySubmitted ? (
            <EmptyState
              title="No matrimonial profile yet"
              description="Create your profile to submit it for admin verification."
              actionLabel="Create my profile"
              onAction={() => setView("create")}
            />
          ) : (
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[20px] font-bold text-ink">
                    {fullName || "My profile"}
                  </h2>
                  <p className="text-[14px] text-muted">
                    {gender === "female" ? "Female" : "Male"} ·{" "}
                    {computedAge ? `${computedAge} years` : "—"} ·{" "}
                    {birthPlace || "—"}
                  </p>
                </div>
                <Badge variant="saffron">Pending verification</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b border-border py-4 text-[14px]">
                <p><strong>Education:</strong> {education || "Not provided"}</p>
                <p><strong>Occupation:</strong> {occupation || "Not provided"}</p>
                <p><strong>Current address:</strong> {currentAddress || "Not provided"}</p>
                <p><strong>Siblings:</strong> {siblings || "Not provided"}</p>
                <p><strong>Father:</strong> {fatherName || "Not provided"} ({fatherOccupation || "—"})</p>
                <p><strong>Father&apos;s mobile:</strong> {fatherMobile || "Not provided"}</p>
                <p><strong>Mother:</strong> {motherName || "Not provided"} ({motherOccupation || "—"})</p>
                <p><strong>Mother&apos;s mobile:</strong> {motherMobile || "Not provided"}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setView("create")}>
                  Edit
                </Button>
                {confirmDeleteMine ? (
                  <>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setMySubmitted(false);
                        setConfirmDeleteMine(false);
                      }}
                    >
                      Confirm delete
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmDeleteMine(false)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setConfirmDeleteMine(true)}
                  >
                    Delete
                  </Button>
                )}
              </div>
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
            <Eyebrow>Matrimonial</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Matrimonial directory
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Verified profiles visible only to approved members after admin
              verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setView("mine")}>
              View my profile
            </Button>
            <Button onClick={() => setView("create")}>Create my profile</Button>
          </div>
        </div>

        {submittedNotice ? (
          <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-3.5 text-[14px] text-ink">
            <strong className="font-semibold text-success">
              Profile submitted:
            </strong>{" "}
            Your profile is pending admin verification before it appears to
            approved members.
          </div>
        ) : null}

        <div className="space-y-3">
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search verified profiles"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by gotra"
              value={gotraFilter}
              onChange={(e) => setGotraFilter(e.target.value)}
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
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 sm:h-9 rounded-full border border-border bg-surface px-4 text-[16px] sm:text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">City: All</option>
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
            title="No profiles found"
            description="Try clearing your search or filters."
            actionLabel="Clear filters"
            onAction={() => {
              setQuery("");
              setGotraFilter("");
              setCityFilter("");
              setPage(1);
            }}
          />
        ) : (
          <>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted">
              <p>
                Showing {pagedProfiles.length} of {filtered.length} profiles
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
              {pagedProfiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setParentContacts(null);
                    setView("detail");
                    fetch(
                      `/api/matrimonial/contacts?profileId=${encodeURIComponent(p.id)}`,
                      { cache: "no-store" }
                    )
                      .then(async (r) => {
                        if (!r.ok) {
                          setParentContacts({ allowed: false });
                          return;
                        }
                        const data = (await r.json()) as {
                          allowed?: boolean;
                          fatherMobile?: string;
                          motherMobile?: string;
                        };
                        setParentContacts({
                          allowed: Boolean(data.allowed),
                          fatherMobile: data.fatherMobile,
                          motherMobile: data.motherMobile,
                        });
                      })
                      .catch(() => setParentContacts({ allowed: false }));
                  }}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 text-left transition-colors hover:border-primary/40 hover:bg-canvas active:scale-[0.99] cursor-pointer"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[17px] font-semibold text-ink truncate">
                        {p.displayName}
                      </h2>
                      <Badge variant="success">Verified</Badge>
                    </div>
                    <p className="text-[14px] text-muted">
                      {p.age} yrs · {p.gotra} gotra · {p.city}
                    </p>
                    <p className="text-[14px] text-ink/85 line-clamp-2">
                      {p.educationOccupation}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-[14px]">
                    <span className="text-muted truncate">{p.profileCode}</span>
                    <span className="shrink-0 font-semibold text-primary group-hover:underline">
                      View profile →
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
                summary={`Showing ${(safePage - 1) * PAGE_SIZE + 1}–${(safePage - 1) * PAGE_SIZE + pagedProfiles.length} of ${filtered.length} profiles`}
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
