/**
 * Red-cell compatibility table (recipient -> compatible donor blood groups).
 * Always calculated on the server for accuracy and privacy.
 */
export const RED_CELL_COMPATIBILITY: Record<string, string[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

export function getCompatibilityLabel(
  recipientGroup: string,
  donorGroup: string
): "Same group" | "Compatible" | null {
  const rec = recipientGroup.trim().toUpperCase();
  const don = donorGroup.trim().toUpperCase();
  const allowed = RED_CELL_COMPATIBILITY[rec];
  if (!allowed || !allowed.includes(don)) return null;
  return rec === don ? "Same group" : "Compatible";
}

export function calculateAgeYears(dob?: string): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? age : null;
}

export interface FamilyDonorMatchItem {
  memberId: string;
  name: string;
  bloodGroup: string;
  matchType: "Same group" | "Compatible";
  age: number | null;
  canDonate: boolean;
  reason?: string;
}

export interface FamilyBloodMatchResult {
  canDonate: FamilyDonorMatchItem[];
  notAvailable: FamilyDonorMatchItem[];
  summaryText: string;
}
