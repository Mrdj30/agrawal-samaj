import { NextResponse } from "next/server";
import { requireServerAdmin } from "@/lib/auth/serverAuth";
import {
  listApplicationsOnServer,
  submitOrResubmitApplicationOnServer,
} from "@/lib/server/store";
import type { MembershipApplication } from "@/lib/data/membershipApplications";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireServerAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }
  return NextResponse.json({
    ok: true,
    applications: listApplicationsOnServer(),
  });
}

export async function POST(request: Request) {
  let body: Partial<MembershipApplication>;
  try {
    body = (await request.json()) as Partial<MembershipApplication>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email.includes("@") || !(body.fullName ?? "").trim() || !(body.mobile ?? "").trim()) {
    return NextResponse.json(
      { ok: false, error: "Full name, mobile number, and email are required." },
      { status: 400 }
    );
  }

  const result = submitOrResubmitApplicationOnServer({
    fullName: (body.fullName ?? "").trim(),
    fatherName: (body.fatherName ?? "").trim(),
    motherName: (body.motherName ?? "").trim(),
    dob: body.dob ?? "",
    gender: body.gender ?? "female",
    bloodGroup: body.bloodGroup ?? "O+",
    gotra: body.gotra ?? "Garg",
    mobile: (body.mobile ?? "").trim(),
    whatsappSameAsMobile: Boolean(body.whatsappSameAsMobile),
    whatsappNumber: (body.whatsappNumber ?? body.mobile ?? "").trim(),
    alternateNumber: (body.alternateNumber ?? "").trim(),
    email,
    emailVerified: Boolean(body.emailVerified),
    address: (body.address ?? "").trim(),
    landmark: (body.landmark ?? "").trim(),
    city: (body.city ?? "Akola").trim(),
    familyCount: Math.max(1, Number(body.familyCount) || 1),
    familyMembers: Array.isArray(body.familyMembers) ? body.familyMembers : [],
    localReference: (body.localReference ?? "").trim(),
    consentGiven: Boolean(body.consentGiven),
    bloodDonorConsent: Boolean(body.bloodDonorConsent),
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        duplicate: true,
        status: result.existing.status,
        referenceCode: result.existing.referenceCode,
        rejectionReason: result.existing.rejectionReason,
        error: result.error,
      },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    application: result.application,
    resubmitted: result.resubmitted,
  });
}
