import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/serverAuth";
import {
  ensureMemberFamilyAndAccount,
  normEmail,
  readDatabase,
  writeDatabase,
} from "@/lib/server/db";
import type { FamilyMember } from "@/types/community";

export const dynamic = "force-dynamic";

function resolveOwnFamily(db: ReturnType<typeof readDatabase>, memberCode: string, rawEmail?: string) {
  const email = rawEmail ? normEmail(rawEmail) : "";
  // Prefer exact email match first so colliding member codes can NEVER leak another user's family
  let member = email
    ? db.members.find((m) => m.email && normEmail(m.email) === email)
    : undefined;
  if (!member) {
    member = db.members.find((m) => {
      if (m.memberCode !== memberCode) return false;
      if (email && m.email && normEmail(m.email) !== email) return false;
      return true;
    });
  }
  const app = email
    ? db.applications.find((a) => normEmail(a.email) === email && a.status === "approved")
    : undefined;

  let mutated = false;

  // Auto-repair: approved application missing isolated member/family record
  if (app && (!member || !db.families.some((f) => f.id === member!.familyId))) {
    const repaired = ensureMemberFamilyAndAccount(db, app);
    member = repaired.member;
    mutated = true;
  }

  if (!member) {
    return { member: null, family: null, mutated };
  }

  let family = db.families.find((f) => f.id === member!.familyId) ?? null;

  // Repair orphan member whose family record does not exist
  if (!family) {
    const newFamId = `fam-${member.memberCode.toLowerCase().replace(/[^a-z0-9]+/g, "")}`;
    family = {
      id: newFamId,
      familyCode: `FAM-${member.memberCode.replace(/\D/g, "") || Date.now()}`,
      familyName: member.familyName || `${member.fullName} family`,
      headName: member.fullName,
      gotra: member.gotra,
      city: member.currentCity || "Akola",
      totalMembersVerified: true,
      updatedAt: new Date().toISOString(),
      memberCount: 1,
      bloodGroups: member.bloodGroup ? [member.bloodGroup] : [],
      designatedContact: member.publicContact || "",
      members: [member],
    };
    member.familyId = newFamId;
    db.families.unshift(family);
    mutated = true;
  }

  if (mutated) {
    writeDatabase(db);
  }

  return { member, family, mutated };
}

/**
 * Loads ONLY the currently logged-in user's own family from the server.
 * Zero hardcoded/fallback family or member IDs.
 */
export async function GET() {
  const session = await getServerSession();
  if (!session || session.user.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const db = readDatabase();
  const { member, family } = resolveOwnFamily(
    db,
    session.user.memberCode,
    session.user.email
  );

  if (!member || !family) {
    return NextResponse.json({
      ok: true,
      family: null,
      members: [],
    });
  }

  const familyMembers = db.members.filter((m) => m.familyId === family.id);
  const safeMembers =
    familyMembers.length > 0 ? familyMembers : [member];

  return NextResponse.json({
    ok: true,
    family: {
      id: family.id,
      familyCode: family.familyCode,
      familyName: family.familyName,
      headName: family.headName,
      gotra: family.gotra,
      city: family.city,
      memberCount: safeMembers.length,
    },
    members: safeMembers,
  });
}

/**
 * Adds or updates a member STRICTLY inside the logged-in user's own family.
 * Blocks any attempt to edit another family with 403 Forbidden.
 */
export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session || session.user.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: {
    id?: string;
    familyId?: string;
    fullName?: string;
    relationship?: FamilyMember["relationship"];
    dob?: string;
    gender?: "male" | "female" | "other";
    bloodGroup?: string;
    mobile?: string;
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
  const { member: ownMember, family: ownFamily } = resolveOwnFamily(
    db,
    session.user.memberCode,
    session.user.email
  );

  if (!ownMember || !ownFamily) {
    return NextResponse.json(
      { ok: false, error: "Your family record could not be found." },
      { status: 404 }
    );
  }

  // Strict server-side isolation: reject editing any other family
  if (body.familyId && body.familyId !== ownFamily.id) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: you can only edit your own family." },
      { status: 403 }
    );
  }

  if (!body.fullName?.trim()) {
    return NextResponse.json(
      { ok: false, error: "Full name is required." },
      { status: 400 }
    );
  }

  if (body.id) {
    const idx = db.members.findIndex((m) => m.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { ok: false, error: "Family member not found." },
        { status: 404 }
      );
    }
    if (db.members[idx].familyId !== ownFamily.id) {
      return NextResponse.json(
        { ok: false, error: "Forbidden: member belongs to another family." },
        { status: 403 }
      );
    }
    db.members[idx] = {
      ...db.members[idx],
      fullName: body.fullName.trim(),
      relationship: body.relationship || db.members[idx].relationship,
      dob: body.dob ?? db.members[idx].dob,
      gender: body.gender || db.members[idx].gender,
      bloodGroup: body.bloodGroup || db.members[idx].bloodGroup,
      publicContact: body.mobile?.trim() ?? db.members[idx].publicContact,
    };
  } else {
    const newMember: FamilyMember = {
      id: `mem-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      memberCode: `M-${Math.floor(2000 + Math.random() * 7000)}`,
      familyId: ownFamily.id,
      familyName: ownFamily.familyName,
      fullName: body.fullName.trim(),
      relationship: body.relationship || "Adult family member",
      gotra: ownFamily.gotra,
      dob: body.dob || "",
      bloodGroup: body.bloodGroup || "O+",
      gender: body.gender || "male",
      currentCity: ownFamily.city,
      nativePlace: ownFamily.city,
      isBloodDonor: false,
      publicContact: body.mobile?.trim() || undefined,
      status: "approved",
    };
    db.members.push(newMember);
  }

  // Recompute own family counts & blood groups
  const updatedMembers = db.members.filter((m) => m.familyId === ownFamily.id);
  const fIdx = db.families.findIndex((f) => f.id === ownFamily.id);
  if (fIdx !== -1) {
    db.families[fIdx] = {
      ...db.families[fIdx],
      memberCount: updatedMembers.length,
      bloodGroups: Array.from(
        new Set(updatedMembers.map((m) => m.bloodGroup).filter(Boolean))
      ),
      members: updatedMembers,
      updatedAt: new Date().toISOString(),
    };
  }

  writeDatabase(db);
  return NextResponse.json({
    ok: true,
    family: db.families[fIdx],
    members: updatedMembers,
  });
}

/**
 * Deletes a member STRICTLY inside the logged-in user's own family.
 */
export async function DELETE(request: Request) {
  const session = await getServerSession();
  if (!session || session.user.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const memberId = (searchParams.get("memberId") ?? "").trim();
  if (!memberId) {
    return NextResponse.json(
      { ok: false, error: "Missing memberId." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const { member: ownMember, family: ownFamily } = resolveOwnFamily(
    db,
    session.user.memberCode,
    session.user.email
  );
  if (!ownMember || !ownFamily) {
    return NextResponse.json(
      { ok: false, error: "Family record not found." },
      { status: 404 }
    );
  }

  const target = db.members.find((m) => m.id === memberId);
  if (!target) {
    return NextResponse.json(
      { ok: false, error: "Member not found." },
      { status: 404 }
    );
  }
  if (target.familyId !== ownFamily.id) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: cannot remove a member from another family." },
      { status: 403 }
    );
  }
  if (target.id === ownMember.id) {
    return NextResponse.json(
      { ok: false, error: "You cannot remove your own member record." },
      { status: 400 }
    );
  }

  db.members = db.members.filter((m) => m.id !== memberId);
  const updatedMembers = db.members.filter((m) => m.familyId === ownFamily.id);
  const fIdx = db.families.findIndex((f) => f.id === ownFamily.id);
  if (fIdx !== -1) {
    db.families[fIdx] = {
      ...db.families[fIdx],
      memberCount: updatedMembers.length,
      bloodGroups: Array.from(
        new Set(updatedMembers.map((m) => m.bloodGroup).filter(Boolean))
      ),
      members: updatedMembers,
      updatedAt: new Date().toISOString(),
    };
  }

  writeDatabase(db);
  return NextResponse.json({
    ok: true,
    family: db.families[fIdx],
    members: updatedMembers,
  });
}
