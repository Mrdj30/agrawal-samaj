import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind CSS classes safely, resolving conflicts via tailwind-merge.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats an Indian mobile number for designated public contacts.
 * Private member numbers must never be passed to member list views.
 */
export function formatDisplayPhone(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned.startsWith("+91") ? phone : `+91 ${phone}`;
}

/**
 * Masks a mobile number for OTP confirmation screens (e.g., ending in 1024).
 */
export function maskPhoneLastFour(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return digits.slice(-4);
}
