import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

let cachedSurnameKey = "";
let cachedSurnameOptions: string[] = [];

/**
 * Server-paginated, server-filtered directory & member endpoint.
 * Supports both website httpOnly cookie AND mobile Bearer token.
 * Never sends the whole database to the browser.
 * Query params:
 *   - page (default 1)
 *   - limit (default 10, max 50)
 *   - q (search string)
 *   - gotra
 *   - surname
 *   - blood
 */
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const rawLimit = Number(searchParams.get("limit") ?? "10") || 10;
  const limit = Math.min(50, Math.max(1, rawLimit));
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const gotra = (searchParams.get("gotra") ?? "").trim();
  const surname = (searchParams.get("surname") ?? "").trim();
  const blood = (searchParams.get("blood") ?? "").trim();
  const status = (searchParams.get("status") ?? "").trim();

  const db = readDatabase();
  const isAdmin = user.role === "admin";

  const surnameKey = `${db.updatedAt}:${db.families.length}`;
  if (surnameKey !== cachedSurnameKey) {
    cachedSurnameOptions = Array.from(
      new Set(db.families.map((f) => f.familyName.replace(" family", "")))
    ).sort();
    cachedSurnameKey = surnameKey;
  }
  const surnameOptions = cachedSurnameOptions;

  const filteredFamilies = db.families.filter((f) => {
    const matchQ =
      !q ||
      f.familyName.toLowerCase().includes(q) ||
      f.headName.toLowerCase().includes(q) ||
      f.gotra.toLowerCase().includes(q);
    const matchG = !gotra || f.gotra === gotra;
    const matchS = !surname || f.familyName.startsWith(surname);
    const matchB = !blood || f.bloodGroups.includes(blood);
    return matchQ && matchG && matchS && matchB;
  });

  const filteredMembers = db.members.filter((m) => {
    const matchQ =
      !q ||
      m.fullName.toLowerCase().includes(q) ||
      m.memberCode.toLowerCase().includes(q) ||
      m.familyName.toLowerCase().includes(q);
    const matchG = !gotra || m.gotra === gotra;
    const matchB = !blood || m.bloodGroup === blood;
    const matchStatus = !status || m.status === status;
    return matchQ && matchG && matchB && matchStatus;
  });

  const start = (page - 1) * limit;

  // Slim projected fields only (never expose private member phone numbers/emails to non-admins)
  const families = filteredFamilies.slice(start, start + limit).map((f) => {
    const bloodGroupCounts: Record<string, number> = {};
    const familyMembers = Array.isArray(f.members)
      ? f.members.map((m) => {
          if (m.bloodGroup) {
            bloodGroupCounts[m.bloodGroup] =
              (bloodGroupCounts[m.bloodGroup] ?? 0) + 1;
          }
          return {
            id: m.id,
            memberCode: m.memberCode,
            fullName: m.fullName,
            relationship: m.relationship,
            bloodGroup: m.bloodGroup,
            status: m.status,
            // Only admins receive member email / phone inside dropdown
            ...(isAdmin
              ? {
                  email: m.email || undefined,
                  publicContact: m.publicContact || undefined,
                }
              : {}),
          };
        })
      : [];
    return {
      id: f.id,
      familyCode: f.familyCode,
      familyName: f.familyName,
      headName: f.headName,
      gotra: f.gotra,
      city: f.city,
      memberCount: f.memberCount,
      bloodGroups: f.bloodGroups,
      bloodGroupCounts,
      designatedContact: f.designatedContact,
      familyMembers,
    };
  });

  const members = filteredMembers.slice(start, start + limit).map((m) => ({
    id: m.id,
    memberCode: m.memberCode,
    familyId: m.familyId,
    familyName: m.familyName,
    fullName: m.fullName,
    relationship: m.relationship,
    gotra: m.gotra,
    bloodGroup: m.bloodGroup,
    status: m.status,
    publicContact:
      isAdmin || m.relationship === "Head" ? m.publicContact : undefined,
    email: isAdmin ? m.email : undefined,
  }));

  return NextResponse.json(
    {
      ok: true,
      page,
      limit,
      families,
      members,
      surnameOptions,
      totalFamilies: filteredFamilies.length,
      totalMembers: filteredMembers.length,
      dbTotalFamilies: db.families.length,
      dbTotalMembers: db.members.length,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=15, stale-while-revalidate=30",
      },
    }
  );
}
