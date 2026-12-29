import { NextResponse } from "next/server";
import seedData from "@/data/seed.json";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase, writeDatabase } from "@/lib/server/db";
import type { BloodDonorProfile, BloodSosRequest } from "@/types/community";

export const dynamic = "force-dynamic";

export interface EnrichedAdminBloodSos extends BloodSosRequest {
  matchingMembersCount: number;
  consentedAvailableDonorsCount: number;
  familyHeadContacts: Array<{
    familyId: string;
    familyName: string;
    headName: string;
    headContact: string;
    groupCount: number;
    availableDonorCount: number;
  }>;
}

function buildEnrichedList(db: ReturnType<typeof readDatabase>) {
  const hospitals = db.hospitals ?? [];
  const bloodResponses = db.bloodResponses ?? [];
  const bloodDonors = (seedData.bloodDonors as BloodDonorProfile[]) ?? [];
  const availableDonorIds = new Set(
    bloodDonors
      .filter((d) => d.consentGiven && d.availableToday)
      .map((d) => d.memberId)
  );

  const requests: EnrichedAdminBloodSos[] = (db.bloodSosRequests ?? []).map((req) => {
    const cityLower = req.city.trim().toLowerCase();
    const bg = req.bloodGroup;

    // Match hospital details from preserved db.hospitals without inventing coords
    const matchedHospital = hospitals.find(
      (h) =>
        h.city.toLowerCase() === cityLower &&
        h.name.toLowerCase() === req.hospital.toLowerCase()
    );

    // Matching families in that city with that blood group
    const familyHeadContacts: EnrichedAdminBloodSos["familyHeadContacts"] = [];
    let matchingMembersCount = 0;
    let consentedAvailableDonorsCount = 0;

    for (const fam of db.families) {
      if (fam.city.toLowerCase() !== cityLower) continue;
      const membersArr = Array.isArray(fam.members) ? fam.members : [];
      const groupMembers =
        membersArr.length > 0
          ? membersArr.filter((m) => m.bloodGroup === bg)
          : fam.bloodGroups.includes(bg)
          ? []
          : [];
      const groupCount =
        membersArr.length > 0
          ? groupMembers.length
          : fam.bloodGroups.includes(bg)
          ? 1
          : 0;
      if (groupCount <= 0) continue;

      matchingMembersCount += groupCount;
      const availableDonorCount = groupMembers.filter((m) =>
        availableDonorIds.has(m.id)
      ).length;
      consentedAvailableDonorsCount += availableDonorCount;

      familyHeadContacts.push({
        familyId: fam.id,
        familyName: fam.familyName,
        headName: fam.headName,
        headContact: fam.designatedContact,
        groupCount,
        availableDonorCount,
      });
    }

    // Also include explicit consented "I can donate" responses from /api/blood/respond
    const explicitVolunteers = bloodResponses.filter(
      (r) => r.requestId === req.id && r.consentGiven
    ).length;

    familyHeadContacts.sort(
      (a, b) => b.availableDonorCount - a.availableDonorCount || b.groupCount - a.groupCount
    );

    return {
      ...req,
      hospitalAddress: req.hospitalAddress ?? matchedHospital?.address ?? `${req.hospital}, ${req.city}`,
      latitude: req.latitude ?? matchedHospital?.latitude,
      longitude: req.longitude ?? matchedHospital?.longitude,
      requesterName: req.requesterName ?? "Registered member",
      contact1: req.contact1 ?? "+91 00000 01024",
      contact2: req.contact2 ?? "",
      matchingMembersCount,
      consentedAvailableDonorsCount: consentedAvailableDonorsCount + explicitVolunteers,
      familyHeadContacts,
    };
  });

  const counts = {
    pending: requests.filter((r) => r.status === "pending").length,
    active: requests.filter((r) => r.status === "matching").length,
    fulfilled: requests.filter((r) => r.status === "fulfilled").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };

  return { requests, counts };
}

/**
 * GET /api/admin/blood-sos
 * Admin-only endpoint returning all Blood SOS requests enriched with live
 * matching member counts, consented available donor counts, and family head contacts.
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
  const { requests, counts } = buildEnrichedList(db);
  return NextResponse.json({ ok: true, requests, counts });
}

/**
 * POST /api/admin/blood-sos
 * Body: { id, action: "approve" | "reject" | "fulfill", reason? }
 * Server-verified admin action persisting directly to /data/samaj-db.json.
 */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  let body: {
    id?: string;
    action?: "approve" | "reject" | "fulfill";
    reason?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const id = (body.id ?? "").trim();
  const action = body.action;
  if (!id || !["approve", "reject", "fulfill"].includes(action ?? "")) {
    return NextResponse.json(
      { ok: false, error: "Valid id and action (approve, reject, fulfill) are required." },
      { status: 400 }
    );
  }

  if (action === "reject" && !(body.reason ?? "").trim()) {
    return NextResponse.json(
      { ok: false, error: "A rejection reason is required." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const target = (db.bloodSosRequests ?? []).find((r) => r.id === id);
  if (!target) {
    return NextResponse.json(
      { ok: false, error: "Blood SOS request not found." },
      { status: 404 }
    );
  }

  const now = new Date().toISOString();
  if (action === "approve") {
    target.status = "matching";
    target.rejectionReason = undefined;
  } else if (action === "reject") {
    target.status = "rejected";
    target.rejectionReason = (body.reason ?? "").trim();
  } else if (action === "fulfill") {
    target.status = "fulfilled";
  }
  target.reviewedAt = now;

  writeDatabase(db);
  const { requests, counts } = buildEnrichedList(db);
  return NextResponse.json({
    ok: true,
    request: target,
    requests,
    counts,
    message:
      action === "approve"
        ? "Blood SOS request approved and moved to Active."
        : action === "reject"
        ? "Blood SOS request rejected."
        : "Blood SOS request marked as Fulfilled.",
  });
}
