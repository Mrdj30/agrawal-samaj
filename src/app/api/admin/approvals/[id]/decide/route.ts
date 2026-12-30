import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import {
  approveApplicationOnServer,
  rejectApplicationOnServer,
} from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  let body: { action?: "approve" | "reject"; reason?: string };
  try {
    body = (await request.json()) as {
      action?: "approve" | "reject";
      reason?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  if (body.action === "approve") {
    const res = approveApplicationOnServer(id);
    if (!res.ok) {
      return NextResponse.json(res, { status: 404 });
    }
    return NextResponse.json(res);
  }

  if (body.action === "reject") {
    const reason = (body.reason ?? "").trim();
    if (!reason) {
      return NextResponse.json(
        { ok: false, error: "Please provide a reason for rejection." },
        { status: 400 }
      );
    }
    const res = rejectApplicationOnServer(id, reason);
    if (!res.ok) {
      return NextResponse.json(res, { status: 404 });
    }
    return NextResponse.json(res);
  }

  return NextResponse.json(
    { ok: false, error: "Invalid action." },
    { status: 400 }
  );
}
