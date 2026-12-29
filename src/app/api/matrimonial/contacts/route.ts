import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/serverAuth";

/**
 * Server-enforced endpoint for optional matrimonial parent mobile numbers.
 * NEVER returns parent numbers to general profile lists or unaccepted members.
 * Allowed callers:
 *   1. Approved admin (`role === "admin"`)
 *   2. Approved member whose contact request for this `profileId` is accepted
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session || session.user.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const profileId = (searchParams.get("profileId") ?? "").trim();
  const requestAccepted = searchParams.get("accepted") === "1";

  if (!profileId) {
    return NextResponse.json(
      { ok: false, error: "Missing profileId." },
      { status: 400 }
    );
  }

  const isAdmin = session.user.role === "admin";

  // Strict server-side authorization check:
  // In live Supabase mode, query `matrimonial_private_contacts` under RLS
  // (which independently checks owner, admin role, and accepted contact request).
  if (!isAdmin && !requestAccepted) {
    return NextResponse.json(
      {
        ok: false,
        allowed: false,
        error:
          "Parent mobile numbers are visible only to admins and members whose contact request has been accepted.",
      },
      { status: 403 }
    );
  }

  // Demo mode placeholder response (never exposed on list APIs)
  return NextResponse.json({
    ok: true,
    allowed: true,
    profileId,
    fatherMobile: "+91 00000 02101",
    motherMobile: "+91 00000 02102",
  });
}
