import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  MAX_PIN_ATTEMPTS,
  TRUSTED_DEVICE_COOKIE,
  getTrustedDevice,
} from "@/lib/auth/pinStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const device = getTrustedDevice(deviceId);

  if (!device) {
    return NextResponse.json({ trusted: false });
  }

  return NextResponse.json({
    trusted: true,
    name: device.name,
    email: device.email,
    memberCode: device.memberCode,
    role: device.role,
    attemptsRemaining: Math.max(0, MAX_PIN_ATTEMPTS - device.failedAttempts),
  });
}
