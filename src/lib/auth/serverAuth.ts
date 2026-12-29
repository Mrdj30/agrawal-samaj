import { cookies } from "next/headers";
import type { DemoUser } from "./demoAuth";
import {
  INACTIVITY_LOCK_MS,
  LAST_ACTIVITY_COOKIE,
  getSessionVersion,
} from "./pinStore";

export const DEMO_SESSION_COOKIE = "samaj_demo_session";

export interface ServerSession {
  user: DemoUser & {
    email?: string;
    lastEmailOtpAt?: number;
    sessionVersion?: number;
  };
  mode: "demo" | "supabase";
}

/**
 * Checks whether dummy OTP login is permitted in the current runtime.
 * Disabled by default in production; set ALLOW_DEMO_OTP=true (with
 * NEXT_PUBLIC_DATA_MODE=demo) only for hosted demo deployments.
 */
export function isDemoOtpAllowed(): boolean {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE ?? "demo";
  if (mode !== "demo") return false;
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEMO_OTP === "true"
  );
}

/**
 * Checks whether the current session cookie has exceeded the 4-minute inactivity timeout.
 */
export async function isSessionLockedByInactivity(): Promise<boolean> {
  const cookieStore = await cookies();
  const rawActivity = cookieStore.get(LAST_ACTIVITY_COOKIE)?.value;
  if (!rawActivity) return false;
  const lastActivity = Number(rawActivity);
  if (!Number.isFinite(lastActivity) || lastActivity <= 0) return true;
  return Date.now() - lastActivity > INACTIVITY_LOCK_MS;
}

/**
 * Reads the current authenticated session on the server.
 * Enforces the 4-minute inactivity lock on the server: if idle > 4 minutes,
 * returns null so protected routes/APIs require PIN unlock again.
 */
export async function getServerSession(): Promise<ServerSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!raw) return null;

  // Enforce 4-minute inactivity / away timeout on the server
  const rawActivity = cookieStore.get(LAST_ACTIVITY_COOKIE)?.value;
  if (rawActivity) {
    const lastActivity = Number(rawActivity);
    if (
      !Number.isFinite(lastActivity) ||
      Date.now() - lastActivity > INACTIVITY_LOCK_MS
    ) {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as ServerSession["user"];
    if (!parsed?.memberCode || !parsed?.status || !parsed?.role) {
      return null;
    }
    if (
      parsed.email &&
      parsed.sessionVersion !== undefined &&
      parsed.sessionVersion !== getSessionVersion(parsed.email)
    ) {
      return null;
    }
    return { user: parsed, mode: "demo" };
  } catch {
    return null;
  }
}

/**
 * Server-side admin check: requires an approved user with role === "admin".
 */
export async function requireServerAdmin(): Promise<ServerSession | null> {
  const session = await getServerSession();
  if (!session) return null;
  if (session.user.status !== "approved" || session.user.role !== "admin") {
    return null;
  }
  return session;
}
