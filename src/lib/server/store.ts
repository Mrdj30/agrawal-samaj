import type { DemoAccount } from "@/lib/auth/pinStore";
import type { MembershipApplication } from "@/lib/data/membershipApplications";
import {
  ensureMemberFamilyAndAccount,
  normEmail,
  normPhone,
  readDatabase,
  writeDatabase,
} from "./db";

export { normEmail, normPhone };

export function listApplicationsOnServer(): MembershipApplication[] {
  return readDatabase().applications;
}

export function getApplicationByEmailOnServer(
  email: string
): MembershipApplication | null {
  const target = normEmail(email);
  if (!target) return null;
  const db = readDatabase();
  return db.applications.find((a) => normEmail(a.email) === target) ?? null;
}

export function getApplicationByIdOnServer(
  id: string
): MembershipApplication | null {
  const db = readDatabase();
  return db.applications.find((a) => a.id === id) ?? null;
}

/**
 * Looks up a login account by normalized email from /data/samaj-db.json.
 * Auto-repairs any approved application missing a member, family, or login account.
 */
export function findAccountOnServer(email: string): DemoAccount | undefined {
  const target = normEmail(email);
  if (!target) return undefined;
  const db = readDatabase();

  const existing = db.accounts.find((a) => normEmail(a.email) === target);
  if (existing) return existing;

  // Only scan applications when no account exists yet (auto-repair approved applications).
  const approvedApp = db.applications.find(
    (a) => normEmail(a.email) === target && a.status === "approved"
  );

  if (approvedApp) {
    const { account } = ensureMemberFamilyAndAccount(db, approvedApp);
    writeDatabase(db);
    return account;
  }

  return undefined;
}

export function submitOrResubmitApplicationOnServer(
  input: Omit<
    MembershipApplication,
    "id" | "referenceCode" | "status" | "submittedAt" | "rejectionReason"
  >
):
  | { ok: true; application: MembershipApplication; resubmitted: boolean }
  | {
      ok: false;
      duplicate: true;
      existing: MembershipApplication;
      error: string;
    } {
  const db = readDatabase();
  const email = normEmail(input.email);
  const phone = normPhone(input.mobile);

  const existingAcc = db.accounts.find((a) => normEmail(a.email) === email);
  const existingByEmail = db.applications.find(
    (a) => normEmail(a.email) === email
  );

  if (existingAcc && !existingByEmail) {
    return {
      ok: false,
      duplicate: true,
      existing: {
        ...input,
        id: "existing-account",
        referenceCode: existingAcc.memberCode,
        memberCode: existingAcc.memberCode,
        status: "approved",
        submittedAt: new Date().toISOString(),
        email,
      },
      error: "An approved account with this email already exists. Please sign in.",
    };
  }

  if (existingByEmail) {
    if (existingByEmail.status === "rejected") {
      const updated: MembershipApplication = {
        ...input,
        email,
        id: existingByEmail.id,
        referenceCode: existingByEmail.referenceCode,
        status: "pending",
        rejectionReason: undefined,
        reviewedAt: undefined,
        submittedAt: new Date().toISOString(),
      };
      db.applications = db.applications.map((a) =>
        a.id === existingByEmail.id ? updated : a
      );
      writeDatabase(db);
      return { ok: true, application: updated, resubmitted: true };
    }

    return {
      ok: false,
      duplicate: true,
      existing: existingByEmail,
      error:
        existingByEmail.status === "approved"
          ? "Your application is already approved. Please sign in."
          : "Your application is already waiting for approval.",
    };
  }

  const existingByPhone =
    phone.length === 10
      ? db.applications.find(
          (a) => normPhone(a.mobile) === phone && a.status !== "rejected"
        )
      : undefined;

  if (existingByPhone) {
    return {
      ok: false,
      duplicate: true,
      existing: existingByPhone,
      error: "An application with this mobile number already exists.",
    };
  }

  const record: MembershipApplication = {
    ...input,
    email,
    id: `app-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    referenceCode: `APP-${Math.floor(1000 + Math.random() * 9000)}`,
    status: "pending",
    submittedAt: new Date().toISOString(),
  };

  db.applications.unshift(record);
  writeDatabase(db);
  return { ok: true, application: record, resubmitted: false };
}

/**
 * Approves an application atomically in /data/samaj-db.json:
 *   - marks application `approved`
 *   - creates login account, family record, AND member record using exact entered data
 */
export function approveApplicationOnServer(id: string):
  | { ok: true; application: MembershipApplication; account: DemoAccount }
  | { ok: false; error: string } {
  const db = readDatabase();
  const idx = db.applications.findIndex((a) => a.id === id);
  if (idx === -1) {
    return { ok: false, error: "Application not found." };
  }

  const updatedApp: MembershipApplication = {
    ...db.applications[idx],
    email: normEmail(db.applications[idx].email),
    status: "approved",
    rejectionReason: undefined,
    reviewedAt: new Date().toISOString(),
  };
  const { account } = ensureMemberFamilyAndAccount(db, updatedApp);
  db.applications[idx] = updatedApp;
  writeDatabase(db);

  return { ok: true, application: updatedApp, account };
}

export function rejectApplicationOnServer(
  id: string,
  reason: string
): { ok: true; application: MembershipApplication } | { ok: false; error: string } {
  const db = readDatabase();
  const idx = db.applications.findIndex((a) => a.id === id);
  if (idx === -1) {
    return { ok: false, error: "Application not found." };
  }
  const updatedApp: MembershipApplication = {
    ...db.applications[idx],
    status: "rejected",
    rejectionReason: reason.trim(),
    reviewedAt: new Date().toISOString(),
  };
  db.applications[idx] = updatedApp;
  writeDatabase(db);
  return { ok: true, application: updatedApp };
}
