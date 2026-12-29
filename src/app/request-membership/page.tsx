"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  Input,
  MobileInput,
  Select,
  Textarea,
  Button,
} from "@/components";
import { BLOOD_GROUP_OPTIONS, GOTRA_OPTIONS } from "@/data/dummy";
import {
  findDuplicateApplication,
  getLatestApplication,
  submitMembershipApplication,
  type ApplicationFamilyMember,
} from "@/lib/data/membershipApplications";

const STEP_LABELS = ["Personal", "Contact", "Family", "Review"];

function getTodayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(n.getDate()).padStart(2, "0")}`;
}

function calcAge(dobIso: string): string {
  if (!dobIso) return "";
  const b = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(b.getTime())) return "";
  const today = new Date();
  if (b > today) return "";
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return age >= 0 ? `${age} years` : "";
}

export default function RequestMembershipPage() {
  const router = useRouter();
  const todayIso = getTodayIso();

  const [step, setStep] = React.useState(0);
  const [editingId, setEditingId] = React.useState<string | undefined>(undefined);
  const [rejectedReason, setRejectedReason] = React.useState<string>("");
  const [error, setError] = React.useState("");
  const [existingNotice, setExistingNotice] = React.useState<{
    status: "pending" | "approved" | "rejected";
    message: string;
    email: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Step 1: Personal
  const [fullName, setFullName] = React.useState("");
  const [fatherName, setFatherName] = React.useState("");
  const [motherName, setMotherName] = React.useState("");
  const [dob, setDob] = React.useState("");
  const [gender, setGender] = React.useState<"male" | "female" | "other">("female");
  const [bloodGroup, setBloodGroup] = React.useState("O+");
  const [gotra, setGotra] = React.useState("Garg");

  // Step 2: Contact + Email OTP verification
  const [mobile, setMobile] = React.useState("");
  const [whatsappSameAsMobile, setWhatsappSameAsMobile] = React.useState(true);
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [alternateNumber, setAlternateNumber] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [emailVerified, setEmailVerified] = React.useState(false);
  const [address, setAddress] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [city, setCity] = React.useState("Akola");

  // Step 3: Family
  const [familyCount, setFamilyCount] = React.useState("1");
  const [familyMembers, setFamilyMembers] = React.useState<ApplicationFamilyMember[]>([]);
  const [localReference, setLocalReference] = React.useState("");

  // Step 4: Consent
  const [consentGiven, setConsentGiven] = React.useState(false);
  const [bloodDonorConsent, setBloodDonorConsent] = React.useState(false);

  // Pre-fill when editing a rejected application or passing ?email=...
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email")?.trim().toLowerCase() ?? "";
    if (emailParam) setEmail(emailParam);

    if (params.get("edit") === "1" && emailParam) {
      fetch(`/api/membership/status?email=${encodeURIComponent(emailParam)}`, {
        cache: "no-store",
      })
        .then((r) => r.json())
        .then((data: { ok?: boolean; application?: ReturnType<typeof getLatestApplication> }) => {
          const app = data.application;
          if (!app) return;
          setEditingId(app.id);
          if (app.status === "rejected" && app.rejectionReason) {
            setRejectedReason(app.rejectionReason);
          }
          setFullName(app.fullName);
          setFatherName(app.fatherName);
          setMotherName(app.motherName);
          setDob(app.dob);
          setGender(app.gender);
          setBloodGroup(app.bloodGroup);
          setGotra(app.gotra);
          setMobile(app.mobile);
          setWhatsappSameAsMobile(app.whatsappSameAsMobile);
          setWhatsappNumber(app.whatsappNumber);
          setAlternateNumber(app.alternateNumber);
          setEmail(app.email);
          setEmailVerified(app.emailVerified);
          setAddress(app.address);
          setLandmark(app.landmark);
          setCity(app.city);
          setFamilyCount(String(app.familyCount));
          setFamilyMembers(app.familyMembers);
          setLocalReference(app.localReference);
          setBloodDonorConsent(app.bloodDonorConsent);
        })
        .catch(() => {});
      return;
    }

    if (params.get("edit") === "1") {
      const latest = getLatestApplication();
      if (latest) {
        setEditingId(latest.id);
        if (latest.status === "rejected" && latest.rejectionReason) {
          setRejectedReason(latest.rejectionReason);
        }
        setFullName(latest.fullName);
        setFatherName(latest.fatherName);
        setMotherName(latest.motherName);
        setDob(latest.dob);
        setGender(latest.gender);
        setBloodGroup(latest.bloodGroup);
        setGotra(latest.gotra);
        setMobile(latest.mobile);
        setWhatsappSameAsMobile(latest.whatsappSameAsMobile);
        setWhatsappNumber(latest.whatsappNumber);
        setAlternateNumber(latest.alternateNumber);
        setEmail(latest.email);
        setEmailVerified(latest.emailVerified);
        setAddress(latest.address);
        setLandmark(latest.landmark);
        setCity(latest.city);
        setFamilyCount(String(latest.familyCount));
        setFamilyMembers(latest.familyMembers);
        setLocalReference(latest.localReference);
        setBloodDonorConsent(latest.bloodDonorConsent);
      }
    }
  }, []);

  const computedAge = calcAge(dob);

  const handleSendOtp = () => {
    if (!email.trim().includes("@")) {
      setError("Enter a valid email address first.");
      return;
    }
    setError("");
    setOtpSent(true);
  };

  const handleVerifyOtp = () => {
    if (otpCode.trim() !== "123456") {
      setError("Invalid OTP code. Use demo OTP 123456.");
      return;
    }
    setError("");
    setEmailVerified(true);
    setOtpSent(false);
  };

  const addFamilyRow = () => {
    setFamilyMembers((prev) => [
      ...prev,
      { id: `fm-${Date.now()}`, name: "", relation: "Spouse", dob: "", bloodGroup: "O+" },
    ]);
  };

  const updateFamilyRow = (
    id: string,
    key: keyof Omit<ApplicationFamilyMember, "id">,
    value: string
  ) => {
    setFamilyMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [key]: value } : m))
    );
  };

  const removeFamilyRow = (id: string) => {
    setFamilyMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const validateAndNext = async () => {
    setError("");
    setExistingNotice(null);
    if (step === 0) {
      if (!fullName.trim() || !fatherName.trim() || !motherName.trim()) {
        setError("Full name, father's name, and mother's name are required.");
        return;
      }
      if (!dob || dob > todayIso) {
        setError("Enter a valid date of birth (not in the future).");
        return;
      }
      if (!gotra) {
        setError("Please select your gotra.");
        return;
      }
    } else if (step === 1) {
      if (mobile.replace(/\D/g, "").length < 10) {
        setError("Enter a valid 10-digit mobile number.");
        return;
      }
      if (!email.trim().includes("@")) {
        setError("Enter a valid email address.");
        return;
      }
      if (!emailVerified) {
        setError("Please verify your email address with OTP before continuing.");
        return;
      }
      if (!address.trim() || !city.trim()) {
        setError("Address and city are required.");
        return;
      }
      // Check server status for existing application with this email
      try {
        const res = await fetch(
          `/api/membership/status?email=${encodeURIComponent(email.trim().toLowerCase())}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          status?: "none" | "pending" | "approved" | "rejected";
          rejectionReason?: string;
        };
        if (data.status === "pending") {
          setExistingNotice({
            status: "pending",
            message: "Your request is already waiting for approval.",
            email: email.trim().toLowerCase(),
          });
          return;
        }
        if (data.status === "approved") {
          setExistingNotice({
            status: "approved",
            message: "This email is already approved. Sign in to continue.",
            email: email.trim().toLowerCase(),
          });
          return;
        }
        // If rejected, allow continuing & resubmitting with the exact same email!
        if (data.status === "rejected" && data.rejectionReason) {
          setRejectedReason(data.rejectionReason);
        }
      } catch {
        // Continue to server submit which also validates duplicates authoritatively.
      }
    } else if (step === 2) {
      // No mandatory reference required
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setExistingNotice(null);
    if (!consentGiven) {
      setError("Please confirm the membership consent checkbox before submitting.");
      return;
    }

    const payload = {
      fullName: fullName.trim(),
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      dob,
      gender,
      bloodGroup,
      gotra,
      mobile: mobile.trim(),
      whatsappSameAsMobile,
      whatsappNumber: (whatsappSameAsMobile ? mobile : whatsappNumber).trim(),
      alternateNumber: alternateNumber.trim(),
      email: email.trim().toLowerCase(),
      emailVerified: true,
      address: address.trim(),
      landmark: landmark.trim(),
      city: city.trim(),
      familyCount: Math.max(1, Number(familyCount) || 1),
      familyMembers: [],
      localReference: localReference.trim(),
      consentGiven: true,
      bloodDonorConsent,
    };

    setSubmitting(true);
    try {
      const res = await fetch("/api/membership/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        duplicate?: boolean;
        status?: "pending" | "approved" | "rejected";
        error?: string;
      };
      if (!res.ok || !data.ok) {
        if (data.duplicate && (data.status === "pending" || data.status === "approved")) {
          setExistingNotice({
            status: data.status,
            message: data.error || "An application already exists.",
            email: payload.email,
          });
        } else {
          setError(data.error || "Unable to submit application.");
        }
        return;
      }

      // Mirror in client cache for instant status feedback
      submitMembershipApplication(payload, editingId);
      router.push(`/approval-pending?email=${encodeURIComponent(payload.email)}`);
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = ((step + 1) / STEP_LABELS.length) * 100;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader minimal badgeLabel="NEW MEMBER" />

      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 py-8 sm:py-12">
        <Card className="p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-2">
            <Eyebrow>Private access · Step {step + 1} of 4</Eyebrow>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-ink">
              Request membership
            </h1>
            <p className="text-[14px] text-muted">
              Complete these 4 short steps. Only approved members can access
              community pages.
            </p>
          </div>

          {rejectedReason ? (
            <div className="rounded-xl border border-[#F2CECA] bg-danger-tint px-4 py-3 text-[14px] text-danger">
              <strong>Previous submission rejected:</strong> {rejectedReason}.
              Update your details below and resubmit.
            </div>
          ) : null}

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
              {STEP_LABELS.map((label, idx) => (
                <span
                  key={label}
                  className={idx <= step ? "text-primary" : "text-muted"}
                >
                  {idx + 1}. {label}
                </span>
              ))}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-tint">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {step === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                <Input label="Father's name *" value={fatherName} onChange={(e) => setFatherName(e.target.value)} required />
                <Input label="Mother's name *" value={motherName} onChange={(e) => setMotherName(e.target.value)} required />
                <Input label="Date of birth *" type="date" max={todayIso} value={dob} onChange={(e) => setDob(e.target.value)} required />
                <Input label="Age (auto-calculated)" value={computedAge || "—"} readOnly disabled />
                <Select
                  label="Gender *"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "male" | "female" | "other")}
                  options={[
                    { label: "Female", value: "female" },
                    { label: "Male", value: "male" },
                    { label: "Other", value: "other" },
                  ]}
                />
                <Select
                  label="Blood group"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  options={BLOOD_GROUP_OPTIONS.map((bg) => ({ label: bg, value: bg }))}
                />
                <Select
                  label="Gotra *"
                  value={gotra}
                  onChange={(e) => setGotra(e.target.value)}
                  options={GOTRA_OPTIONS.map((g) => ({ label: g, value: g }))}
                />
              </div>
            ) : step === 1 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <MobileInput
                    label="Mobile number *"
                    value={mobile}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMobile(v);
                      if (whatsappSameAsMobile) setWhatsappNumber(v);
                    }}
                    required
                  />
                  <div className="space-y-2">
                    <MobileInput
                      label="WhatsApp number"
                      value={whatsappSameAsMobile ? mobile : whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      disabled={whatsappSameAsMobile}
                    />
                    <label className="flex items-center gap-2 text-[14px] text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={whatsappSameAsMobile}
                        onChange={(e) => {
                          setWhatsappSameAsMobile(e.target.checked);
                          if (e.target.checked) setWhatsappNumber(mobile);
                        }}
                        className="h-4 w-4 accent-primary"
                      />
                      <span>Same as mobile</span>
                    </label>
                  </div>
                  <MobileInput
                    label="Alternate number (Optional)"
                    value={alternateNumber}
                    onChange={(e) => setAlternateNumber(e.target.value)}
                  />
                  <Input label="City *" value={city} onChange={(e) => setCity(e.target.value)} required />
                </div>

                {/* Email OTP verification */}
                <div className="rounded-xl border border-border bg-canvas p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <Input
                        label="Email address *"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setEmailVerified(false);
                        }}
                        disabled={emailVerified}
                        required
                      />
                    </div>
                    {emailVerified ? (
                      <span className="inline-flex h-12 items-center gap-1.5 px-3 text-[14px] font-semibold text-success">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Verified
                      </span>
                    ) : (
                      <Button type="button" variant="outline" onClick={handleSendOtp}>
                        Send OTP
                      </Button>
                    )}
                  </div>
                  {otpSent && !emailVerified ? (
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <div className="flex-1">
                        <Input
                          label="Enter 6-digit OTP (demo: 123456)"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                        />
                      </div>
                      <Button type="button" onClick={handleVerifyOtp}>
                        Verify email
                      </Button>
                    </div>
                  ) : null}
                </div>

                <Textarea label="Address *" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} required />
                <Input label="Landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} />
              </div>
            ) : step === 2 ? (
              <div className="space-y-4">
                <div className="max-w-[320px]">
                  <Input
                    label="Number of family members"
                    type="number"
                    min={1}
                    value={familyCount}
                    onChange={(e) => setFamilyCount(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-canvas p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                  <p><strong>Name:</strong> {fullName}</p>
                  <p><strong>Parents:</strong> {fatherName} / {motherName}</p>
                  <p><strong>DOB / Age:</strong> {dob} ({computedAge || "—"})</p>
                  <p><strong>Gender / Blood:</strong> {gender} · {bloodGroup}</p>
                  <p><strong>Gotra:</strong> {gotra}</p>
                  <p><strong>City:</strong> {city}</p>
                  <p><strong>Mobile:</strong> {mobile}</p>
                  <p><strong>WhatsApp:</strong> {whatsappSameAsMobile ? mobile : whatsappNumber}</p>
                  <p><strong>Email:</strong> {email} (Verified)</p>
                  <p className="sm:col-span-2"><strong>Address:</strong> {address}{landmark ? `, ${landmark}` : ""}</p>
                  <p className="sm:col-span-2"><strong>Family count:</strong> {familyCount}</p>
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-[#EBD5DC] bg-tint p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => setConsentGiven(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                  <span className="text-[14px] text-ink">
                    <strong>Membership consent *:</strong> I confirm these details are accurate and request approval from Akola Agrawal Samaj.
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bloodDonorConsent}
                    onChange={(e) => setBloodDonorConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                  <span className="text-[14px] text-ink">
                    <strong>Blood donor consent (Optional):</strong> I agree to be contacted by coordinators for urgent Blood SOS matching.
                  </span>
                </label>
              </div>
            )}

            {existingNotice ? (
              <div
                className="rounded-xl border border-border bg-tint px-4 py-3 text-[14px] space-y-1.5 text-ink"
                role="status"
              >
                <p className="font-semibold">{existingNotice.message}</p>
                {existingNotice.status === "approved" ? (
                  <Link
                    href="/auth"
                    className="inline-block font-semibold text-primary underline underline-offset-2"
                  >
                    Sign in to your account →
                  </Link>
                ) : (
                  <Link
                    href={`/approval-pending?email=${encodeURIComponent(existingNotice.email)}`}
                    className="inline-block font-semibold text-primary underline underline-offset-2"
                  >
                    View application status →
                  </Link>
                )}
              </div>
            ) : null}

            {error ? (
              <p className="text-[14px] font-medium text-danger" role="alert">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
              {step > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => {
                    setError("");
                    setStep((s) => s - 1);
                  }}
                >
                  Back
                </Button>
              ) : (
                <Link href="/auth" className="text-[14px] font-semibold text-primary hover:underline">
                  Already approved? Sign in
                </Link>
              )}

              {step < 3 ? (
                <Button
                  type="button"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => void validateAndNext()}
                >
                  Continue
                </Button>
              ) : (
                <Button type="submit" isLoading={submitting}>
                  {editingId ? "Resubmit application" : "Submit for approval"}
                </Button>
              )}
            </div>
          </form>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}
