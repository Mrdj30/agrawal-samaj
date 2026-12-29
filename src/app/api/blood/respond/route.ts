import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase, writeDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

function computeBloodResponseCounts(
  responses: Array<{ requestId: string; consentGiven: boolean }>
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const r of responses) {
    if (!r.consentGiven) continue;
    counts[r.requestId] = (counts[r.requestId] ?? 0) + 1;
  }
  return counts;
}

/**
 * GET /api/blood/respond
 * Returns which blood requests the current user has volunteered for
 * and aggregate anonymous counts. Never exposes private phone numbers or donor names.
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
  const responses = db.bloodResponses ?? [];
  const myResponses = responses
    .filter(
      (r) =>
        r.consentGiven &&
        (r.userEmail === user.email || r.memberCode === user.memberCode)
    )
    .map((r) => r.requestId);

  return NextResponse.json({
    ok: true,
    myResponses,
    counts: computeBloodResponseCounts(responses),
  });
}

/**
 * POST /api/blood/respond
 * Body: { requestId, consentGiven, availableNow?, bloodGroup?, city? }
 * Saves a consented "I can donate" response to the shared database.
 * Private contact numbers are NEVER returned to other members.
 */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Please sign in to respond to a blood request." },
      { status: 401 }
    );
  }

  let body: {
    requestId?: string;
    consentGiven?: boolean;
    availableNow?: boolean;
    bloodGroup?: string;
    city?: string;
    donorMemberId?: string;
    donorMemberName?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const requestId = (body.requestId ?? "").trim();
  if (!requestId) {
    return NextResponse.json(
      { ok: false, error: "Blood request ID is required." },
      { status: 400 }
    );
  }
  if (body.consentGiven !== true) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please confirm consent before submitting your willingness to donate.",
      },
      { status: 400 }
    );
  }

  const db = readDatabase();
  if (!db.bloodResponses) db.bloodResponses = [];

  const now = new Date().toISOString();
  const existing = db.bloodResponses.find(
    (r) =>
      r.requestId === requestId &&
      (r.userEmail === user.email || r.memberCode === user.memberCode)
  );

  if (existing) {
    existing.consentGiven = true;
    existing.availableNow = body.availableNow ?? true;
    existing.bloodGroup = body.bloodGroup || existing.bloodGroup;
    existing.city = body.city || existing.city;
    existing.updatedAt = now;
  } else {
    db.bloodResponses.push({
      requestId,
      userEmail: user.email,
      memberCode: user.memberCode,
      userName: body.donorMemberName || user.name,
      bloodGroup: body.bloodGroup,
      city: body.city,
      consentGiven: true,
      availableNow: body.availableNow ?? true,
      updatedAt: now,
    });
  }

  writeDatabase(db);

  const counts = computeBloodResponseCounts(db.bloodResponses);
  return NextResponse.json({
    ok: true,
    requestId,
    responded: true,
    count: counts[requestId] ?? 1,
    counts,
    message:
      "Thank you. Your consent to donate has been recorded securely. Your private number stays protected.",
  });
}
