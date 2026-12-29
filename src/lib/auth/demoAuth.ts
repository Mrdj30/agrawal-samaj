import type { ApprovalStatus } from "@/types/community";

export const DUMMY_OTP_CODE = "123456";
export const AUTH_STORAGE_KEY = "akola_samaj_auth_session";
export const PENDING_PHONE_KEY = "akola_samaj_pending_phone";

export interface DemoUser {
  phone: string;
  normalizedPhone: string;
  name: string;
  memberCode: string;
  status: ApprovalStatus;
  role: "member" | "admin";
}

export const DEMO_ACCOUNTS: DemoUser[] = [
  // Test ADMIN login
  {
    phone: "+91 00000 01001",
    normalizedPhone: "0000001001",
    name: "Rajesh Agrawal",
    memberCode: "M-1001",
    status: "approved",
    role: "admin",
  },
  // Test MEMBER login
  {
    phone: "+91 00000 01024",
    normalizedPhone: "0000001024",
    name: "Kavita Goyal",
    memberCode: "M-1024",
    status: "approved",
    role: "member",
  },
];

/** Strips non-digits and optional leading 91 country code for matching. */
export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

/** Finds a known demo account by phone number. */
export function findDemoAccount(phone: string): DemoUser | undefined {
  const normalized = normalizeIndianPhone(phone);
  return DEMO_ACCOUNTS.find((acc) => acc.normalizedPhone === normalized);
}

/** Generates a consistent member ID matching M-XXXX format. */
export function generateMembershipRef(): string {
  return "M-1042";
}
