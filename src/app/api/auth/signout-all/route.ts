import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  DEMO_SESSION_COOKIE,
  OTP_STEP_COOKIE,
  TRUSTED_DEVICE_COOKIE,
  buildCookieOptions,
  getTrustedDevice,
  revokeAllDevicesForEmail,
} from "@/lib/auth/pinStore";

export async function POST() {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const sessionRaw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;

  let email = getTrustedDevice(deviceId)?.email;
  if (!email && sessionRaw) {
    try {
      const parsed = JSON.parse(decodeURIComponent(sessionRaw)) as {
        email?: string;
      };
      email = parsed.email;
    } catch {
      // ignore
    }
  }

  if (email) {
    revokeAllDevicesForEmail(email);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(TRUSTED_DEVICE_COOKIE, "", buildCookieOptions(0));
  res.cookies.set(DEMO_SESSION_COOKIE, "", buildCookieOptions(0));
  res.cookies.set(OTP_STEP_COOKIE, "", buildCookieOptions(0));
  return res;
}
