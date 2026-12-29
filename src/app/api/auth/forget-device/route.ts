import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  TRUSTED_DEVICE_COOKIE,
  buildCookieOptions,
  removeTrustedDevice,
} from "@/lib/auth/pinStore";

export async function POST() {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  removeTrustedDevice(deviceId);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(TRUSTED_DEVICE_COOKIE, "", buildCookieOptions(0));
  return res;
}
