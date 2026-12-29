import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "@/lib/api";
import { APPROVAL_QUEUE, SITE_META } from "@/data/dummy";

const STORAGE_KEY = "samaj_mobile_approvals_decisions_v1";

export interface MobileApprovalItem {
  id: string;
  type: string;
  title: string;
  ref: string;
  detail: string;
  status: "pending" | "approved" | "rejected";
}

type Listener = () => void;

// Shared in-memory state so Overview and Approvals stay 100% synchronized immediately
let state: {
  initialized: boolean;
  items: MobileApprovalItem[];
  totalFamilies: number;
  totalMembers: number;
  serverPendingCount: number | null;
  loading: boolean;
  decisions: Record<string, "approved" | "rejected">;
} = {
  initialized: false,
  items: APPROVAL_QUEUE.map((q) => ({
    id: q.id,
    type: q.type,
    title: q.title,
    ref: q.reference,
    detail: q.meta,
    status: q.status === "approved" || q.status === "rejected" ? q.status : "pending",
  })),
  totalFamilies: Number(SITE_META.totalFamilies) || 100,
  totalMembers: Number(SITE_META.totalMembers) || 354,
  serverPendingCount: null,
  loading: false,
  decisions: {},
};

const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

async function loadSavedDecisions(): Promise<Record<string, "approved" | "rejected">> {
  try {
    if (Platform.OS === "web") {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      return raw ? (JSON.parse(raw) as Record<string, "approved" | "rejected">) : {};
    }
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, "approved" | "rejected">) : {};
  } catch {
    return {};
  }
}

async function saveDecisions(decisions: Record<string, "approved" | "rejected">): Promise<void> {
  try {
    const serialized = JSON.stringify(decisions);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, serialized);
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, serialized);
  } catch {
    // Non-fatal fallback
  }
}

async function initializeAndRefresh(): Promise<void> {
  if (!state.initialized) {
    state.decisions = await loadSavedDecisions();
    state.items = state.items.map((item) =>
      state.decisions[item.id] ? { ...item, status: state.decisions[item.id] } : item
    );
    state.initialized = true;
    emit();
  }

  state.loading = true;
  emit();

  const res = await apiRequest<{
    ok?: boolean;
    totalFamilies?: number;
    totalMembers?: number;
    pendingCount?: number;
    pendingApplications?: Array<{
      id: string;
      fullName: string;
      referenceCode: string;
      city: string;
      gotra: string;
      status: "pending" | "approved" | "rejected";
    }>;
  }>("/api/admin/summary");

  state.loading = false;
  if (res.ok && res.data) {
    if (typeof res.data.totalFamilies === "number") state.totalFamilies = res.data.totalFamilies;
    if (typeof res.data.totalMembers === "number") state.totalMembers = res.data.totalMembers;
    if (Array.isArray(res.data.pendingApplications) && res.data.pendingApplications.length > 0) {
      const serverIds = new Set(res.data.pendingApplications.map((a) => a.id));
      const serverItems: MobileApprovalItem[] = res.data.pendingApplications.map((a) => ({
        id: a.id,
        type: "Membership",
        title: a.fullName,
        ref: a.referenceCode,
        detail: `${a.city} · ${a.gotra} gotra`,
        status: state.decisions[a.id] ?? "pending",
      }));
      const extraLocal = state.items.filter((it) => !serverIds.has(it.id) && it.type !== "Membership");
      state.items = [...serverItems, ...extraLocal];
    }
    if (typeof res.data.pendingCount === "number") {
      state.serverPendingCount = res.data.pendingCount;
    }
  }
  emit();
}

export async function decideApprovalItem(
  id: string,
  decision: "approved" | "rejected"
): Promise<void> {
  state.decisions = { ...state.decisions, [id]: decision };
  state.items = state.items.map((it) => (it.id === id ? { ...it, status: decision } : it));
  if (state.serverPendingCount !== null && state.serverPendingCount > 0) {
    state.serverPendingCount = Math.max(0, state.serverPendingCount - 1);
  }
  emit();
  await saveDecisions(state.decisions);

  // Sync decision to website server API if it is a membership application (non-blocking)
  void apiRequest(`/api/admin/approvals/${encodeURIComponent(id)}/decide`, {
    method: "POST",
    body: {
      decision: decision === "approved" ? "approve" : "reject",
      reason: decision === "rejected" ? "Rejected from mobile admin panel." : undefined,
    },
  });
}

export function useApprovalsStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    if (!state.initialized) {
      void initializeAndRefresh();
    }
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const refresh = useCallback(() => {
    void initializeAndRefresh();
  }, []);

  const pendingItems = state.items.filter((it) => it.status === "pending");

  return {
    allItems: state.items,
    pendingItems,
    pendingCount: pendingItems.length,
    totalFamilies: state.totalFamilies,
    totalMembers: state.totalMembers,
    loading: state.loading,
    approveItem: (id: string) => decideApprovalItem(id, "approved"),
    rejectItem: (id: string) => decideApprovalItem(id, "rejected"),
    refresh,
  };
}
