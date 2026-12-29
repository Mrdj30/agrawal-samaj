// Browser-safe copy of reserved demo accounts (avoids pulling server-only fs/db into client bundles)
const DEMO_EMAIL_ACCOUNTS = [
  { email: "admin@example.com", phone: "" },
  { email: "member@example.com", phone: "+91 00000 01024" },
];

export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface ApplicationFamilyMember {
  id: string;
  name: string;
  relation: string;
  dob: string;
  bloodGroup: string;
}

export interface MembershipApplication {
  id: string;
  referenceCode: string;
  memberCode?: string;
  status: ApplicationStatus;
  rejectionReason?: string;
  submittedAt: string;
  reviewedAt?: string;

  // Step 1: Personal
  fullName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  gender: "male" | "female" | "other";
  bloodGroup: string;
  gotra: string;

  // Step 2: Contact
  mobile: string;
  whatsappSameAsMobile: boolean;
  whatsappNumber: string;
  alternateNumber: string;
  email: string;
  emailVerified: boolean;
  address: string;
  landmark: string;
  city: string;

  // Step 3: Family
  familyCount: number;
  familyMembers: ApplicationFamilyMember[];
  localReference: string;

  // Step 4: Consent
  consentGiven: boolean;
  bloodDonorConsent: boolean;
}

const STORAGE_KEY = "samaj_membership_applications_v1";
const EVENT_NAME = "samaj-applications-updated";

export function normalizeDigits(val: string): string {
  return val.replace(/\D/g, "").slice(-10);
}

export function loadApplications(): MembershipApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MembershipApplication[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveApplications(apps: MembershipApplication[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Ignore storage quota errors.
  }
}

export function findDuplicateApplication(
  email: string,
  mobile: string,
  excludeId?: string
): string | null {
  const normEmail = email.trim().toLowerCase();
  const normPhone = normalizeDigits(mobile);

  // Check demo registered accounts
  const hitDemo = DEMO_EMAIL_ACCOUNTS.find(
    (a) =>
      a.email.toLowerCase() === normEmail ||
      (a.phone && normPhone.length === 10 && normalizeDigits(a.phone) === normPhone)
  );
  if (hitDemo) {
    return hitDemo.email.toLowerCase() === normEmail
      ? "An account with this email already exists."
      : "An account with this mobile number already exists.";
  }

  const apps = loadApplications();
  for (const app of apps) {
    if (excludeId && app.id === excludeId) continue;
    if (app.email.trim().toLowerCase() === normEmail) {
      return "A membership application with this email already exists.";
    }
    if (normPhone.length === 10 && normalizeDigits(app.mobile) === normPhone) {
      return "A membership application with this mobile number already exists.";
    }
  }
  return null;
}

export function submitMembershipApplication(
  input: Omit<
    MembershipApplication,
    "id" | "referenceCode" | "status" | "submittedAt" | "rejectionReason"
  >,
  existingId?: string
): MembershipApplication {
  const apps = loadApplications();
  const nowIso = new Date().toISOString();

  if (existingId) {
    const existing = apps.find((a) => a.id === existingId);
    const updated: MembershipApplication = {
      ...input,
      id: existingId,
      referenceCode: existing?.referenceCode ?? `APP-${Math.floor(1000 + Math.random() * 9000)}`,
      status: "pending",
      rejectionReason: undefined,
      submittedAt: nowIso,
    };
    saveApplications(apps.map((a) => (a.id === existingId ? updated : a)));
    return updated;
  }

  const record: MembershipApplication = {
    ...input,
    id: `app-${Date.now()}`,
    referenceCode: `APP-${Math.floor(1000 + Math.random() * 9000)}`,
    status: "pending",
    submittedAt: nowIso,
  };
  saveApplications([record, ...apps]);
  return record;
}

export function approveApplicationById(id: string): MembershipApplication | null {
  const apps = loadApplications();
  const target = apps.find((a) => a.id === id);
  if (!target) return null;
  const approved: MembershipApplication = {
    ...target,
    status: "approved",
    rejectionReason: undefined,
    reviewedAt: new Date().toISOString(),
    memberCode: target.memberCode ?? `M-${Math.floor(2000 + Math.random() * 7000)}`,
  };
  saveApplications(apps.map((a) => (a.id === id ? approved : a)));
  return approved;
}

export function rejectApplicationById(
  id: string,
  reason: string
): MembershipApplication | null {
  const apps = loadApplications();
  const target = apps.find((a) => a.id === id);
  if (!target) return null;
  const rejected: MembershipApplication = {
    ...target,
    status: "rejected",
    rejectionReason: reason.trim(),
    reviewedAt: new Date().toISOString(),
  };
  saveApplications(apps.map((a) => (a.id === id ? rejected : a)));
  return rejected;
}

export function getLatestApplication(): MembershipApplication | null {
  const apps = loadApplications();
  return apps[0] ?? null;
}

export function subscribeApplications(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT_NAME, cb);
    window.removeEventListener("storage", cb);
  };
}
