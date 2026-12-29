"use client";

import * as React from "react";
import {
  CheckCircle2,
  Droplets,
  FileText,
  Home,
  LayoutGrid,
  MessageSquare,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { WorkspaceShell, type SidebarItem } from "@/components";
import { ApprovedGate } from "@/components/auth/ApprovedGate";
import { ADMIN_COUNTS_EVENT } from "@/lib/data/adminSync";

function buildSidebarItems(
  pendingCount: number | null,
  pendingSosCount: number | null,
  pendingBusinessCount: number | null
): SidebarItem[] {
  return [
    { label: "Overview", href: "/admin", icon: <LayoutGrid className="h-4 w-4" /> },

    {
      group: "REQUESTS",
      label: "Approvals",
      href: "/admin/approvals",
      icon: <CheckCircle2 className="h-4 w-4" />,
      badge:
        pendingCount !== null && pendingCount > 0
          ? String(pendingCount)
          : undefined,
    },
    {
      group: "REQUESTS",
      label: "Blood SOS",
      href: "/admin/blood-sos",
      icon: <Droplets className="h-4 w-4" />,
      badge:
        pendingSosCount !== null && pendingSosCount > 0
          ? String(pendingSosCount)
          : undefined,
    },

    {
      group: "MANAGE",
      label: "Members & families",
      href: "/admin/members",
      icon: <Users className="h-4 w-4" />,
    },
    {
      group: "MANAGE",
      label: "Business",
      href: "/admin/business",
      icon: <Store className="h-4 w-4" />,
      badge:
        pendingBusinessCount !== null && pendingBusinessCount > 0
          ? String(pendingBusinessCount)
          : undefined,
    },
    {
      group: "MANAGE",
      label: "Content",
      href: "/admin/content",
      icon: <FileText className="h-4 w-4" />,
    },

    {
      group: "MESSAGING",
      label: "Automatic wishes",
      href: "/admin/wishes",
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      group: "MESSAGING",
      label: "Bulk WhatsApp",
      href: "/admin/whatsapp",
      icon: <MessageSquare className="h-4 w-4" />,
    },

    {
      dividerBefore: true,
      label: "Community home",
      href: "/",
      icon: <Home className="h-4 w-4" />,
    },
  ];
}

export const ADMIN_SIDEBAR_ITEMS: SidebarItem[] = buildSidebarItems(null, null, null);

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [pendingCount, setPendingCount] = React.useState<number | null>(null);
  const [pendingSosCount, setPendingSosCount] = React.useState<number | null>(null);
  const [pendingBusinessCount, setPendingBusinessCount] = React.useState<number | null>(null);

  const fetchCounts = React.useCallback(() => {
    fetch("/api/admin/summary", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            pendingCount?: number;
            pendingSosCount?: number;
            pendingBusinessCount?: number;
          } | null
        ) => {
          if (data?.ok) {
            if (typeof data.pendingCount === "number") {
              setPendingCount(data.pendingCount);
            }
            if (typeof data.pendingSosCount === "number") {
              setPendingSosCount(data.pendingSosCount);
            }
            if (typeof data.pendingBusinessCount === "number") {
              setPendingBusinessCount(data.pendingBusinessCount);
            }
          }
        }
      )
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    fetchCounts();
    window.addEventListener(ADMIN_COUNTS_EVENT, fetchCounts);
    return () => window.removeEventListener(ADMIN_COUNTS_EVENT, fetchCounts);
  }, [fetchCounts]);

  const items = React.useMemo(
    () => buildSidebarItems(pendingCount, pendingSosCount, pendingBusinessCount),
    [pendingCount, pendingSosCount, pendingBusinessCount]
  );

  return (
    <ApprovedGate>
      <WorkspaceShell
        workspaceLabel="Admin workspace"
        sidebarEyebrow="Administration"
        sidebarItems={items}
        userName="Samaj Admin"
      >
        {children}
      </WorkspaceShell>
    </ApprovedGate>
  );
}
