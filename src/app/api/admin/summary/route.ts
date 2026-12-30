import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/**
 * Single authoritative source for admin counts & pending approvals queue.
 * Supports both website httpOnly cookie AND mobile Bearer token.
 * Reads directly from /data/samaj-db.json so sidebar badge, filter counts,
 * dashboard KPI, /admin/approvals list, and mobile app ALWAYS match exactly.
 */
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  const db = readDatabase();
  const pendingApplications = db.applications.filter(
    (a) => a.status === "pending"
  );
  const bloodSos = db.bloodSosRequests ?? [];
  const sosCounts = {
    pending: bloodSos.filter((r) => r.status === "pending").length,
    active: bloodSos.filter((r) => r.status === "matching").length,
    fulfilled: bloodSos.filter((r) => r.status === "fulfilled").length,
    rejected: bloodSos.filter((r) => r.status === "rejected").length,
  };
  const businesses = db.businesses ?? [];
  const businessCounts = {
    pending: businesses.filter((b) => b.status === "pending").length,
    approved: businesses.filter((b) => b.status === "approved").length,
    rejected: businesses.filter((b) => b.status === "rejected").length,
  };

  // Unified pending total so Approvals badge matches Membership + Blood SOS + Business pending
  const totalPendingCount =
    pendingApplications.length + sosCounts.pending + businessCounts.pending;

  return NextResponse.json({
    ok: true,
    totalFamilies: db.families.length,
    totalMembers: db.members.length,
    pendingCount: totalPendingCount,
    pendingApplicationsCount: pendingApplications.length,
    pendingSosCount: sosCounts.pending,
    pendingBusinessCount: businessCounts.pending,
    sosCounts,
    businessCounts,
    pendingApplications,
  });
}
