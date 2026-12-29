import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  DEMO_SESSION_COOKIE,
  INACTIVITY_LOCK_MS,
  LAST_ACTIVITY_COOKIE,
  buildCookieOptions,
} from "@/lib/auth/pinStore";

/**
 * Server-enforced activity heartbeat.
 * - If the session has been inactive for > 4 minutes, clears the active session
 *   cookie (keeping the trusted device cookie intact) and returns 401 { locked: true }.
 * - Otherwise, refreshes the httpOnly `samaj_last_activity` timestamp.
 */
export async function POST() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(DEMO_SESSION_COOKIE)?.value;

  if (!sessionCookie) {
    return NextResponse.json({ ok: false, locked: true }, { status: 401 });
  }

  const rawActivity = cookieStore.get(LAST_ACTIVITY_COOKIE)?.value;
  const now = Date.now();

  if (rawActivity) {
    const lastActivity = Number(rawActivity);
    if (!Number.isFinite(lastActivity) || now - lastActivity > INACTIVITY_LOCK_MS) {
      const res = NextResponse.json(
        { ok: false, locked: true, error: "Session locked due to inactivity." },
        { status: 401 }
      );
      res.cookies.set(DEMO_SESSION_COOKIE, "", buildCookieOptions(0));
      return res;
    }
  }

  const res = NextResponse.json({ ok: true, lastActivityAt: now });
  res.cookies.set(
    LAST_ACTIVITY_COOKIE,
    String(now),
    buildCookieOptions(60 * 60 * 24)
  );
  return res;
}
