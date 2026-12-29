import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase, writeDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

function computeRsvpCounts(
  rsvps: Array<{ eventId: string; status: "going" | "not_going" }>
): Record<string, { going: number; notGoing: number }> {
  const counts: Record<string, { going: number; notGoing: number }> = {};
  for (const r of rsvps) {
    if (!counts[r.eventId]) {
      counts[r.eventId] = { going: 0, notGoing: 0 };
    }
    if (r.status === "going") counts[r.eventId].going += 1;
    else counts[r.eventId].notGoing += 1;
  }
  return counts;
}

/**
 * GET /api/events/rsvp
 * Returns the logged-in user's RSVP selections.
 * Only admins receive aggregate Going / Not going counts.
 * Never exposes emails or private phone numbers.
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
  const rsvps = db.eventRsvps ?? [];
  const myRsvps: Record<string, "going" | "not_going"> = {};

  for (const r of rsvps) {
    if (r.userEmail === user.email || r.memberCode === user.memberCode) {
      myRsvps[r.eventId] = r.status;
    }
  }

  const isAdmin = user.role === "admin";
  return NextResponse.json({
    ok: true,
    myRsvps,
    counts: isAdmin ? computeRsvpCounts(rsvps) : undefined,
  });
}

/**
 * POST /api/events/rsvp
 * Body: { eventId: string, status: "going" | "not_going" }
 * Persists the user's RSVP in /data/samaj-db.json (shared between website & mobile app).
 */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Please sign in to RSVP for events." },
      { status: 401 }
    );
  }

  let body: { eventId?: string; status?: "going" | "not_going" };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const eventId = (body.eventId ?? "").trim();
  const status = body.status;
  if (!eventId || (status !== "going" && status !== "not_going")) {
    return NextResponse.json(
      { ok: false, error: "Valid eventId and status (going or not_going) are required." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  if (!db.eventRsvps) db.eventRsvps = [];

  const now = new Date().toISOString();
  const existing = db.eventRsvps.find(
    (r) =>
      r.eventId === eventId &&
      (r.userEmail === user.email || r.memberCode === user.memberCode)
  );

  if (existing) {
    existing.status = status;
    existing.userName = user.name;
    existing.updatedAt = now;
  } else {
    db.eventRsvps.push({
      eventId,
      userEmail: user.email,
      memberCode: user.memberCode,
      userName: user.name,
      status,
      updatedAt: now,
    });
  }

  writeDatabase(db);

  const isAdmin = user.role === "admin";
  return NextResponse.json({
    ok: true,
    eventId,
    status,
    message:
      status === "going"
        ? "RSVP saved: You are marked as Going."
        : "RSVP saved: You are marked as Not going.",
    counts: isAdmin ? computeRsvpCounts(db.eventRsvps) : undefined,
  });
}
