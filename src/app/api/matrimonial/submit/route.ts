import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/serverAuth";

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

function calculateAge(dobIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return null;
  const birth = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  if (birth > today) return null;
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session || session.user.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Only approved members can submit a matrimonial profile." },
      { status: 403 }
    );
  }

  let body: {
    fullName?: string;
    gender?: "male" | "female";
    dob?: string;
    birthPlace?: string;
    education?: string;
    occupation?: string;
    currentAddress?: string;
    fatherName?: string;
    fatherOccupation?: string;
    motherName?: string;
    motherOccupation?: string;
    siblings?: string;
    consentGiven?: boolean;
    biodataFileName?: string;
    biodataMimeType?: string;
    biodataSizeBytes?: number;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!body.consentGiven) {
    return NextResponse.json(
      { ok: false, error: "Consent is required before submitting a profile." },
      { status: 400 }
    );
  }

  if (body.gender !== "male" && body.gender !== "female") {
    return NextResponse.json(
      { ok: false, error: "Please select gender (Male or Female)." },
      { status: 400 }
    );
  }

  const age = calculateAge(body.dob ?? "");
  if (age === null) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid date of birth (not in the future)." },
      { status: 400 }
    );
  }

  // Legal marriage age check enforced on the server
  const minAge = body.gender === "female" ? 18 : 21;
  if (age < minAge) {
    return NextResponse.json(
      {
        ok: false,
        error: `Profile does not meet legal marriage age requirement (${body.gender === "female" ? "female 18+" : "male 21+"}).`,
      },
      { status: 400 }
    );
  }

  if (body.biodataFileName) {
    const isPdf =
      body.biodataMimeType === "application/pdf" ||
      body.biodataFileName.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return NextResponse.json(
        { ok: false, error: "Biodata must be a PDF file only." },
        { status: 400 }
      );
    }
    if ((body.biodataSizeBytes ?? 0) > MAX_PDF_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Biodata PDF must be 5 MB or smaller." },
        { status: 400 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    status: "pending",
    computedAge: age,
    message:
      "Profile submitted for admin verification. It will be visible only to approved members once verified.",
  });
}
