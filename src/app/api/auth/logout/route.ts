import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  DEMO_SESSION_COOKIE,
  LAST_ACTIVITY_COOKIE,
  OTP_STEP_COOKIE,
  TRUSTED_DEVICE_COOKIE,
  buildCookieOptions,
  removeTrustedDevice,
} from "@/lib/auth/pinStore";

/**
 * Full logout for members and admins:
 *  - Ends server session
 *  - Removes trusted device record from server store (keeps saved account PIN hash!)
 *  - Clears session, last-activity, OTP-step, AND trusted-device cookies
 * Next login requires email + OTP and goes straight to the email login screen.
 */
export async function POST() {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  if (deviceId) {
    removeTrustedDevice(deviceId);
  }

  const response = NextResponse.json({ ok: true });
  const expired = buildCookieOptions(0);
  response.cookies.set(DEMO_SESSION_COOKIE, "", expired);
  response.cookies.set(LAST_ACTIVITY_COOKIE, "", expired);
  response.cookies.set(OTP_STEP_COOKIE, "", expired);
  response.cookies.set(TRUSTED_DEVICE_COOKIE, "", expired);
  return response;
}
