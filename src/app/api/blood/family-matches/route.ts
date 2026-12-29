import { NextResponse } from "next/server";
import seedData from "@/data/seed.json";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase } from "@/lib/server/db";
import {
  calculateAgeYears,
  getCompatibilityLabel,
  type FamilyBloodMatchResult,
  type FamilyDonorMatchItem,
} from "@/lib/blood/compatibility";
import type { BloodDonorProfile } from "@/types/community";

export const dynamic = "force-dynamic";

/**
 * GET /api/blood/family-matches
 * Server-side calculation of eligible & matching donors strictly from
 * the LOGGED-IN member's own family only (never returns other families).
 */
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const db = readDatabase();
  const me = db.members.find(
    (m) =>
      m.memberCode === user.memberCode ||
      (m.email && m.email.toLowerCase() === user.email.toLowerCase())
  );

  // Admin accounts or accounts without a family record get empty matches cleanly
  const myFamilyMembers = me
    ? db.members.filter((m) => m.familyId === me.familyId)
    : [];

  const bloodDonors = (seedData.bloodDonors as BloodDonorProfile[]) ?? [];
  const donorByMemberId = new Map<string, BloodDonorProfile>();
  for (const d of bloodDonors) {
    donorByMemberId.set(d.memberId, d);
  }

  const { searchParams } = new URL(request.url);
  const rawGroups = searchParams.get("groups");
  const groups = rawGroups
    ? Array.from(new Set(rawGroups.split(",").map((g) => g.trim()).filter(Boolean)))
    : Array.from(
        new Set((db.bloodSosRequests ?? []).map((r) => r.bloodGroup).filter(Boolean))
      );

  const matchesByGroup: Record<string, FamilyBloodMatchResult> = {};

  for (const recipientGroup of groups) {
    const canDonate: FamilyDonorMatchItem[] = [];
    const notAvailable: FamilyDonorMatchItem[] = [];

    for (const member of myFamilyMembers) {
      if (!member.bloodGroup) continue;
      const matchType = getCompatibilityLabel(recipientGroup, member.bloodGroup);
      if (!matchType) continue;

      const age = calculateAgeYears(member.dob);
      const isAgeEligible = age !== null && age >= 18 && age <= 65;
      const donorProfile = donorByMemberId.get(member.id);
      const hasConsent = Boolean(member.isBloodDonor || donorProfile?.consentGiven);
      const isAvailableNow = Boolean(donorProfile?.availableToday);

      const firstName = member.fullName.split(/\s+/)[0] || member.fullName;

      if (isAgeEligible && hasConsent && isAvailableNow) {
        canDonate.push({
          memberId: member.id,
          name: firstName,
          bloodGroup: member.bloodGroup,
          matchType,
          age,
          canDonate: true,
        });
      } else {
        notAvailable.push({
          memberId: member.id,
          name: firstName,
          bloodGroup: member.bloodGroup,
          matchType,
          age,
          canDonate: false,
          reason: !isAgeEligible
            ? age === null
              ? "Not marked available"
              : "Age outside 18–65"
            : "Not marked available",
        });
      }
    }

    let summaryText = "No matching member in your family";
    if (canDonate.length > 0) {
      const list = canDonate
        .map((d) => `${d.name} (${d.bloodGroup})`)
        .join(", ");
      summaryText = `${canDonate.length} can donate: ${list}`;
    } else if (notAvailable.length > 0) {
      const list = notAvailable
        .map((d) => `${d.name} (${d.bloodGroup})`)
        .join(", ");
      summaryText = `Not marked available: ${list}`;
    }

    matchesByGroup[recipientGroup] = {
      canDonate,
      notAvailable,
      summaryText,
    };
  }

  return NextResponse.json({
    ok: true,
    hasFamily: myFamilyMembers.length > 0,
    matchesByGroup,
  });
}
