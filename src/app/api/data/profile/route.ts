import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/serverAuth";
import { normEmail, readDatabase, writeDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

function findSessionMember(
  db: ReturnType<typeof readDatabase>,
  memberCode: string,
  rawEmail?: string
) {
  const email = rawEmail ? normEmail(rawEmail) : "";
  // 1. Always prefer exact email match so colliding member codes can NEVER leak another user's profile
  if (email) {
    const byEmail = db.members.find(
      (m) => m.email && normEmail(m.email) === email
    );
    if (byEmail) return byEmail;
  }
  // 2. Fallback to memberCode ONLY when the record's email does not conflict with the session email
  return db.members.find((m) => {
    if (m.memberCode !== memberCode) return false;
    if (email && m.email && normEmail(m.email) !== email) return false;
    return true;
  });
}

/**
 * Reads the currently signed-in member's exact persisted profile & application
 * from /data/samaj-db.json. Zero fallback or hardcoded IDs.
 */
export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const db = readDatabase();
  const email = session.user.email ? normEmail(session.user.email) : "";
  const member = findSessionMember(db, session.user.memberCode, email);
  const application = email
    ? db.applications.find((a) => normEmail(a.email) === email)
    : undefined;
  const family = member
    ? db.families.find((f) => f.id === member.familyId)
    : undefined;

  return NextResponse.json({
    ok: true,
    member: member ?? null,
    family: family ?? null,
    application: application ?? null,
  });
}

/**
 * Saves ONLY the signed-in member's own profile edits permanently to /data/samaj-db.json.
 * Rejects attempts to edit any other member's profile (403 Forbidden).
 */
export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: {
    memberId?: string;
    memberCode?: string;
    email?: string;
    fullName?: string;
    dob?: string;
    bloodGroup?: string;
    gender?: "male" | "female" | "other";
    currentCity?: string;
    isBloodDonor?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const email = session.user.email ? normEmail(session.user.email) : "";
  const existing = findSessionMember(db, session.user.memberCode, email);

  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Member record not found for your session." },
      { status: 404 }
    );
  }

  // Explicitly reject edits targeting another member's profile
  if (
    (body.memberId && body.memberId !== existing.id) ||
    (body.memberCode && body.memberCode !== existing.memberCode) ||
    (body.email && email && normEmail(body.email) !== email)
  ) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: you can only edit your own profile." },
      { status: 403 }
    );
  }

  const idx = db.members.findIndex((m) => m.id === existing.id);
  const updated = {
    ...existing,
    fullName: body.fullName?.trim() || existing.fullName,
    dob: body.dob || existing.dob,
    bloodGroup: body.bloodGroup || existing.bloodGroup,
    gender: body.gender || existing.gender,
    currentCity: body.currentCity?.trim() || existing.currentCity,
    isBloodDonor:
      typeof body.isBloodDonor === "boolean"
        ? body.isBloodDonor
        : existing.isBloodDonor,
  };
  db.members[idx] = updated;
  writeDatabase(db);

  return NextResponse.json({ ok: true, member: updated });
}
