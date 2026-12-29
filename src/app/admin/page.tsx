"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, Clock, UserRound, Users } from "lucide-react";
import { Eyebrow, KpiCard, Card, Badge, Button } from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { CountUpNumber } from "@/components/ui/MicroInteractions";
import { SITE_META } from "@/data/dummy";
import { ADMIN_COUNTS_EVENT } from "@/lib/data/adminSync";
import type { MembershipApplication } from "@/lib/data/membershipApplications";

export default function AdminOverviewPage() {
  const [totalFamilies, setTotalFamilies] = React.useState<number | null>(null);
  const [totalMembers, setTotalMembers] = React.useState<number | null>(null);
  const [pendingApps, setPendingApps] = React.useState<MembershipApplication[]>([]);

  const loadSummary = React.useCallback(() => {
    fetch("/api/admin/summary", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            totalFamilies?: number;
            totalMembers?: number;
            pendingApplications?: MembershipApplication[];
          } | null
        ) => {
          if (!data?.ok) return;
          if (typeof data.totalFamilies === "number") {
            setTotalFamilies(data.totalFamilies);
          }
          if (typeof data.totalMembers === "number") {
            setTotalMembers(data.totalMembers);
          }
          if (Array.isArray(data.pendingApplications)) {
            setPendingApps(data.pendingApplications);
          }
        }
      )
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    loadSummary();
    window.addEventListener(ADMIN_COUNTS_EVENT, loadSummary);
    return () => window.removeEventListener(ADMIN_COUNTS_EVENT, loadSummary);
  }, [loadSummary]);

  return (
    <AdminShell>
      <div className="space-y-8">
        <div>
          <Eyebrow>Overview</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Admin overview
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            {SITE_META.demoDate} · {SITE_META.name}
          </p>
        </div>

        {/* 4 KPI Cards — derived from the same /api/admin/summary DB query */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <KpiCard
            label="Total families"
            value={totalFamilies !== null ? <CountUpNumber value={totalFamilies} /> : "—"}
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            label="Total members"
            value={totalMembers !== null ? <CountUpNumber value={totalMembers} /> : "—"}
            icon={<UserRound className="h-5 w-5" />}
          />
          <KpiCard
            label="Pending approvals"
            value={<CountUpNumber value={pendingApps.length} />}
            icon={<Clock className="h-5 w-5 text-[#9B611F]" />}
            highlight="saffron"
          />
          <KpiCard
            label="Today's birthdays"
            value={SITE_META.todaysBirthdaysCount}
            icon={<Calendar className="h-5 w-5" />}
          />
        </div>

        {/* Needs attention & Communication activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 flex flex-col gap-4">
            <h2 className="text-[18px] font-bold text-ink">Needs attention</h2>
            <div className="divide-y divide-border">
              {pendingApps.length === 0 ? (
                <p className="py-4 text-[14px] text-muted">
                  No pending approvals right now.
                </p>
              ) : (
                pendingApps.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink truncate">
                        {item.fullName}
                      </p>
                      <p className="text-[14px] text-muted">
                        {item.referenceCode} · {item.city} · {item.gotra} gotra
                      </p>
                    </div>
                    <Badge variant="saffron">Pending</Badge>
                  </div>
                ))
              )}
            </div>
            <div className="pt-1">
              <Link href="/admin/approvals">
                <Button size="md">Review approvals</Button>
              </Link>
            </div>
          </Card>

          <Card className="p-6 flex flex-col gap-4">
            <h2 className="text-[18px] font-bold text-ink">
              Communication activity
            </h2>
            <div className="divide-y divide-border">
              <Link
                href="/admin/wishes"
                className="flex items-center justify-between gap-4 py-3.5 first:pt-0 hover:bg-canvas/60 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div>
                  <p className="text-[14px] font-semibold text-ink">
                    Automatic birthday wishes
                  </p>
                  <p className="text-[14px] text-muted">
                    6 delivered · 2 scheduled today
                  </p>
                </div>
                <Badge variant="success">On</Badge>
              </Link>
              <Link
                href="/admin/whatsapp"
                className="flex items-center justify-between gap-4 py-3.5 hover:bg-canvas/60 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div>
                  <p className="text-[14px] font-semibold text-ink">
                    New Year Samaj Milan
                  </p>
                  <p className="text-[14px] text-muted">
                    238 delivered · 8 queued · 2 failed
                  </p>
                </div>
                <Badge variant="success">Active</Badge>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
