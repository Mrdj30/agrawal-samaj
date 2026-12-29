"use client";

export const ADMIN_COUNTS_EVENT = "samaj-admin-counts-updated";

export function notifyAdminCountsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ADMIN_COUNTS_EVENT));
}
