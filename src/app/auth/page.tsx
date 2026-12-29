import { cookies } from "next/headers";
import {
  MAX_PIN_ATTEMPTS,
  TRUSTED_DEVICE_COOKIE,
  getTrustedDevice,
} from "@/lib/auth/pinStore";
import { AuthClient } from "./AuthClient";

export const dynamic = "force-dynamic";

export default async function AuthPage() {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const device = getTrustedDevice(deviceId);

  const initialDevice = device
    ? {
        trusted: true,
        name: device.name,
        email: device.email,
        memberCode: device.memberCode,
        role: device.role,
        attemptsRemaining: Math.max(0, MAX_PIN_ATTEMPTS - device.failedAttempts),
      }
    : null;

  return <AuthClient initialDevice={initialDevice} />;
}
