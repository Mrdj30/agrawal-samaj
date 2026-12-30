import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  MAX_PIN_ATTEMPTS,
  TRUSTED_DEVICE_COOKIE,
  getTrustedDevice,
} from "@/lib/auth/pinStore";
import { getServerSession } from "@/lib/auth/serverAuth";
import { findAccountOnServer } from "@/lib/server/store";
import { AuthClient } from "./AuthClient";

export const dynamic = "force-dynamic";

export default async function AuthPage() {
  // Signed-in, unlocked users must NEVER see the login page.
  const session = await getServerSession();
  if (session && session.user.status === "approved") {
    redirect(session.user.role === "admin" ? "/admin" : "/directory");
  }

  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const device = getTrustedDevice(deviceId);

  let initialDevice = null;
  if (device) {
    const account = findAccountOnServer(device.email);
    if (account && account.status === "approved") {
      initialDevice = {
        trusted: true,
        name: account.name,
        email: account.email,
        memberCode: account.memberCode,
        role: account.role,
        attemptsRemaining: Math.max(0, MAX_PIN_ATTEMPTS - device.failedAttempts),
      };
    }
  }

  return <AuthClient initialDevice={initialDevice} />;
}
