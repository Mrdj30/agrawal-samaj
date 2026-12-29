"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronRight, KeyRound, LogOut } from "lucide-react";
import {
  Card,
  Badge,
  Button,
  Input,
  MobileInput,
  Select,
  ToggleSwitch,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { useAuth } from "@/components/auth/AuthContext";
import { BLOOD_GROUP_OPTIONS } from "@/data/dummy";

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

function calcAge(dobIso: string): string {
  if (!dobIso) return "—";
  const birth = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "—";
  const today = new Date();
  if (birth > today) return "—";
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 0 ? `${age} years` : "—";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface ProfileDraft {
  fullName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  gender: string;
  bloodGroup: string;
  mobile: string;
  whatsappSameAsMobile: boolean;
  whatsappNumber: string;
  alternateMobile: string;
  address: string;
  landmark: string;
  bloodDonorAgree: boolean;
  availableNow: boolean;
}

const DEFAULT_DRAFT: ProfileDraft = {
  fullName: "Member",
  fatherName: "",
  motherName: "",
  dob: "",
  gender: "female",
  bloodGroup: "O+",
  mobile: "",
  whatsappSameAsMobile: true,
  whatsappNumber: "",
  alternateMobile: "",
  address: "",
  landmark: "",
  bloodDonorAgree: false,
  availableNow: false,
};

/** Strips any +91 prefix, spaces/dashes, or leading zeros and keeps at most 10 digits. */
function stripPhoneTo10(raw?: string): string {
  if (!raw) return "";
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length > 10) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, "");
  return digits.slice(0, 10);
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const todayIso = getTodayIso();

  const [activeTab, setActiveTab] = React.useState<"profile" | "security">(
    "profile"
  );
  const [draft, setDraft] = React.useState<ProfileDraft>({
    ...DEFAULT_DRAFT,
    fullName: user?.name ?? "Member",
    mobile: user?.phone ?? "",
    whatsappNumber: user?.phone ?? "",
  });
  const [snapshot, setSnapshot] = React.useState<string>("");
  const [familyCount, setFamilyCount] = React.useState<number>(1);
  const [profileErr, setProfileErr] = React.useState("");
  const [profileSaved, setProfileSaved] = React.useState(false);
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Change PIN state
  const [showChangePin, setShowChangePin] = React.useState(false);
  const [currentPin, setCurrentPin] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [pinMsg, setPinMsg] = React.useState("");
  const [pinErr, setPinErr] = React.useState("");
  const [savingPin, setSavingPin] = React.useState(false);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "security") setActiveTab("security");
  }, []);

  // Load persisted profile & live My Family count from server APIs
  React.useEffect(() => {
    Promise.all([
      fetch("/api/data/profile", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch("/api/data/my-family", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([profData, famData]) => {
      if (famData?.ok && Array.isArray(famData.members)) {
        setFamilyCount(famData.members.length);
      }
      if (!profData?.ok) {
        setSnapshot(JSON.stringify(draft));
        return;
      }
      const app = profData.application;
      const mem = profData.member;
      const next: ProfileDraft = {
        fullName: app?.fullName || mem?.fullName || user?.name || "Member",
        fatherName: app?.fatherName || "",
        motherName: app?.motherName || "",
        dob: app?.dob || mem?.dob || "",
        gender: app?.gender || mem?.gender || "female",
        bloodGroup: app?.bloodGroup || mem?.bloodGroup || "O+",
        mobile: stripPhoneTo10(app?.mobile || mem?.publicContact || user?.phone || ""),
        whatsappSameAsMobile:
          typeof app?.whatsappSameAsMobile === "boolean"
            ? app.whatsappSameAsMobile
            : true,
        whatsappNumber: stripPhoneTo10(
          app?.whatsappNumber ||
            app?.mobile ||
            mem?.publicContact ||
            user?.phone ||
            ""
        ),
        alternateMobile: stripPhoneTo10(app?.alternateNumber || ""),
        address: app?.address || "",
        landmark: app?.landmark || "",
        bloodDonorAgree: Boolean(app?.bloodDonorConsent ?? mem?.isBloodDonor),
        availableNow: false,
      };
      setDraft(next);
      setSnapshot(JSON.stringify(next));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDirty = snapshot !== "" && JSON.stringify(draft) !== snapshot;
  const computedAge = calcAge(draft.dob);

  const updateField = <K extends keyof ProfileDraft>(
    key: K,
    value: ProfileDraft[K]
  ) => {
    setProfileSaved(false);
    setDraft((prev) => {
      const sanitized =
        key === "mobile" || key === "whatsappNumber" || key === "alternateMobile"
          ? (stripPhoneTo10(String(value)) as ProfileDraft[K])
          : value;
      const next = { ...prev, [key]: sanitized };
      if (key === "mobile" && prev.whatsappSameAsMobile) {
        next.whatsappNumber = String(sanitized);
      }
      if (key === "whatsappSameAsMobile" && value === true) {
        next.whatsappNumber = prev.mobile;
      }
      if (key === "bloodDonorAgree" && value === false) {
        next.availableNow = false;
      }
      if (key === "availableNow" && value === true && !prev.bloodDonorAgree) {
        next.bloodDonorAgree = true;
      }
      return next;
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.fullName.trim() || !draft.fatherName.trim() || !draft.motherName.trim()) {
      setProfileErr("Full name, father's name, and mother's name are required.");
      return;
    }
    if (draft.dob && draft.dob > todayIso) {
      setProfileErr("Date of birth cannot be in the future.");
      return;
    }

    setSavingProfile(true);
    setProfileErr("");
    try {
      await fetch("/api/data/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: draft.fullName.trim(),
          dob: draft.dob,
          gender: draft.gender,
          bloodGroup: draft.bloodGroup,
          isBloodDonor: draft.bloodDonorAgree,
        }),
      });
      setSnapshot(JSON.stringify(draft));
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch {
      setProfileErr("Unable to save profile right now.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErr("");
    setPinMsg("");
    setSavingPin(true);
    try {
      const res = await fetch("/api/auth/change-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin, newPin, confirmPin }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPinErr(data.error || "Unable to update PIN.");
        return;
      }
      setPinMsg("PIN updated successfully.");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      setShowChangePin(false);
    } catch {
      setPinErr("Unable to update PIN right now.");
    } finally {
      setSavingPin(false);
    }
  };

  const handleSignOutAll = async () => {
    await fetch("/api/auth/signout-all", { method: "POST" }).catch(() => {});
    signOut();
    window.location.href = "/auth";
  };

  return (
    <MemberShell>
      <div className="space-y-4 w-full pb-20">
        {/* Slim ~80px member header */}
        <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-white">
              {getInitials(draft.fullName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[20px] font-bold tracking-[-0.01em] text-ink truncate">
                  {draft.fullName}
                </h1>
                <Badge variant="success">Approved</Badge>
              </div>
              <p className="text-[13px] text-muted truncate">
                {user?.memberCode ?? ""}
                {draft.mobile ? ` · +91 ${draft.mobile}` : ""}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs directly below slim header */}
        <div
          role="tablist"
          aria-label="Profile sections"
          className="flex items-center gap-6 border-b border-border text-[14px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profile"}
            onClick={() => setActiveTab("profile")}
            className={`-mb-px min-h-[42px] border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
              activeTab === "profile"
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Profile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "security"}
            onClick={() => setActiveTab("security")}
            className={`-mb-px min-h-[42px] border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
              activeTab === "security"
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Account & security
          </button>
        </div>

        {activeTab === "profile" ? (
          <form
            onSubmit={handleSaveProfile}
            className={`space-y-4 w-full ${isDirty ? "pb-20" : "pb-2"}`}
          >
            {profileSaved ? (
              <div
                role="status"
                aria-live="polite"
                className="micro-toast-in fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl border border-success-border bg-success-tint px-4 py-2.5 text-[14px] font-semibold text-success flex items-center gap-2 shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Saved
              </div>
            ) : null}

            {profileErr ? (
              <p className="text-[14px] font-medium text-danger" role="alert">
                {profileErr}
              </p>
            ) : null}

            {/* Personal */}
            <Card className="p-4 sm:p-5 space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-wider text-muted">
                Personal
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  label="Full name *"
                  value={draft.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  className="h-[44px]"
                  required
                />
                <Input
                  label="Father's name *"
                  value={draft.fatherName}
                  onChange={(e) => updateField("fatherName", e.target.value)}
                  className="h-[44px]"
                  required
                />
                <Input
                  label="Mother's name *"
                  value={draft.motherName}
                  onChange={(e) => updateField("motherName", e.target.value)}
                  className="h-[44px]"
                  required
                />
                <Input
                  label="Date of birth"
                  type="date"
                  max={todayIso}
                  value={draft.dob}
                  onChange={(e) => updateField("dob", e.target.value)}
                  className="h-[44px]"
                />
                <Input
                  label="Age"
                  value={computedAge}
                  readOnly
                  disabled
                  className="h-[44px]"
                />
                <Select
                  label="Gender"
                  value={draft.gender}
                  onChange={(e) => updateField("gender", e.target.value)}
                  className="h-[44px]"
                  options={[
                    { label: "Female", value: "female" },
                    { label: "Male", value: "male" },
                    { label: "Other", value: "other" },
                  ]}
                />
                <Select
                  label="Blood group"
                  value={draft.bloodGroup}
                  onChange={(e) => updateField("bloodGroup", e.target.value)}
                  className="h-[44px]"
                  options={BLOOD_GROUP_OPTIONS.map((bg) => ({
                    label: bg,
                    value: bg,
                  }))}
                />
              </div>
            </Card>

            {/* Contact */}
            <Card className="p-4 sm:p-5 space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-wider text-muted">
                Contact
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <MobileInput
                  label="Mobile number"
                  value={draft.mobile}
                  onChange={(e) => updateField("mobile", e.target.value)}
                  className="h-[44px]"
                />
                <div className="space-y-1.5">
                  <MobileInput
                    label="WhatsApp number"
                    value={
                      draft.whatsappSameAsMobile
                        ? draft.mobile
                        : draft.whatsappNumber
                    }
                    onChange={(e) =>
                      updateField("whatsappNumber", e.target.value)
                    }
                    disabled={draft.whatsappSameAsMobile}
                    className="h-[44px]"
                  />
                  <label className="flex items-center gap-2 text-[13px] text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.whatsappSameAsMobile}
                      onChange={(e) =>
                        updateField("whatsappSameAsMobile", e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    <span>Same as mobile number</span>
                  </label>
                </div>
                <MobileInput
                  label="Alternate number (Optional)"
                  value={draft.alternateMobile}
                  onChange={(e) =>
                    updateField("alternateMobile", e.target.value)
                  }
                  className="h-[44px]"
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Address"
                    value={draft.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    className="h-[44px]"
                  />
                </div>
                <Input
                  label="Landmark"
                  value={draft.landmark}
                  onChange={(e) => updateField("landmark", e.target.value)}
                  className="h-[44px]"
                />
              </div>
            </Card>

            {/* Family & Donor side-by-side on desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-4 sm:p-5 space-y-3">
                <p className="text-[12px] font-bold uppercase tracking-wider text-muted">
                  Family
                </p>
                <Input
                  label="Number of family members"
                  value={`${familyCount} ${familyCount === 1 ? "member" : "members"}`}
                  readOnly
                  disabled
                  className="h-[44px]"
                  hint="Calculated automatically from My Family."
                />
                <Link
                  href="/my-family"
                  className="inline-block text-[13px] font-semibold text-primary hover:underline"
                >
                  Open My Family →
                </Link>
              </Card>

              <Card className="p-4 sm:p-5 space-y-3 lg:col-span-2 border-[#EBD5DC] bg-tint/60">
                <p className="text-[12px] font-bold uppercase tracking-wider text-primary">
                  Donor
                </p>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.bloodDonorAgree}
                      onChange={(e) =>
                        updateField("bloodDonorAgree", e.target.checked)
                      }
                      className="mt-1 h-4 w-4 accent-primary"
                    />
                    <span className="text-[14px] font-semibold text-ink">
                      I agree to be a blood donor
                      <span className="block font-normal text-[13px] text-muted">
                        Optional. Private numbers are never shared publicly.
                      </span>
                    </span>
                  </label>

                  <div className="shrink-0">
                    <ToggleSwitch
                      checked={draft.availableNow}
                      onChange={(next) => updateField("availableNow", next)}
                      label="Available now"
                    />
                  </div>
                </div>
              </Card>
            </div>

            {/* Sticky Save bar inside scrolling content — shown ONLY when there are unsaved changes */}
            {isDirty ? (
              <div className="sticky bottom-0 z-20 w-full rounded-t-xl border-t border-border bg-surface px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-[13px] font-medium text-ink">
                  You have unsaved changes.
                </p>
                <Button
                  type="submit"
                  disabled={savingProfile}
                  isLoading={savingProfile}
                >
                  Save profile
                </Button>
              </div>
            ) : null}
          </form>
        ) : (
          <div className="space-y-4 max-w-[760px]">
            {pinMsg ? (
              <div className="rounded-xl border border-[#CEE4D9] bg-success-tint px-4 py-3 text-[14px] font-semibold text-success flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {pinMsg}
              </div>
            ) : null}

            <Card className="overflow-hidden divide-y divide-border">
              <button
                type="button"
                onClick={() => {
                  setShowChangePin((v) => !v);
                  setPinErr("");
                }}
                className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-canvas transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-[15px] font-semibold text-ink">
                      Change PIN
                    </p>
                    <p className="text-[13px] text-muted">
                      Update your 4-digit quick sign-in PIN
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
              </button>

              {showChangePin ? (
                <form
                  onSubmit={handleChangePin}
                  className="bg-canvas/70 px-5 py-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Current PIN"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="••••"
                      value={currentPin}
                      onChange={(e) =>
                        setCurrentPin(e.target.value.replace(/\D/g, ""))
                      }
                      className="h-[44px]"
                      required
                    />
                    <Input
                      label="New PIN"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="••••"
                      value={newPin}
                      onChange={(e) =>
                        setNewPin(e.target.value.replace(/\D/g, ""))
                      }
                      className="h-[44px]"
                      required
                    />
                    <Input
                      label="Confirm PIN"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="••••"
                      value={confirmPin}
                      onChange={(e) =>
                        setConfirmPin(e.target.value.replace(/\D/g, ""))
                      }
                      className="h-[44px]"
                      required
                    />
                  </div>
                  {pinErr ? (
                    <p className="text-[14px] font-medium text-danger" role="alert">
                      {pinErr}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" isLoading={savingPin}>
                      Save new PIN
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowChangePin(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : null}

              <button
                type="button"
                onClick={handleSignOutAll}
                className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-danger-tint/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <LogOut className="h-4 w-4 text-danger" aria-hidden="true" />
                  <div>
                    <p className="text-[15px] font-semibold text-danger">
                      Sign out of all devices
                    </p>
                    <p className="text-[13px] text-muted">
                      Removes trusted PIN access everywhere
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  signOut();
                  router.push("/auth");
                }}
                className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-canvas transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[15px] font-semibold text-ink">Sign out</p>
                  <p className="text-[13px] text-muted">
                    Keep this device trusted for PIN sign-in
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
              </button>
            </Card>
          </div>
        )}
      </div>
    </MemberShell>
  );
}
