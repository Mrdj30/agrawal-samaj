import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { findApprovalDetailById } from "@/lib/data/approvalDetails";

export const dynamic = "force-dynamic";

/**
 * Server-protected approval submission detail endpoint.
 * Supports both website httpOnly cookie AND mobile Bearer token.
 * Only approved admins with approval permission can receive applicant details.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required to view applicant details." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const detail = findApprovalDetailById(id);
  if (!detail) {
    return NextResponse.json(
      { ok: false, error: "Approval request not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, detail });
}
