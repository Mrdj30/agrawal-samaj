import { NextResponse } from "next/server";
import { requireServerAdmin } from "@/lib/auth/serverAuth";

/**
 * Simulated WhatsApp bulk send endpoint.
 * - Requires server-verified admin role.
 * - ALWAYS runs in test mode (sends nothing to any external WhatsApp provider).
 */
export async function POST(request: Request) {
  const session = await requireServerAdmin();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  let body: { type?: string; audience?: string; message?: string };
  try {
    body = (await request.json()) as {
      type?: string;
      audience?: string;
      message?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!body.message?.trim()) {
    return NextResponse.json(
      { ok: false, error: "Message text is required." },
      { status: 400 }
    );
  }

  // Test mode: never calls an external WhatsApp API
  return NextResponse.json({
    ok: true,
    mode: "test",
    sentExternally: false,
    campaignCode: "WA-024",
    type: body.type ?? "Event",
    audience: body.audience ?? "Opted-in members · Akola",
    summary: {
      total: 248,
      delivered: 238,
      queued: 8,
      failed: 2,
    },
  });
}
