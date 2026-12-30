import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  DEMO_SESSION_COOKIE,
  LAST_ACTIVITY_COOKIE,
  OTP_STEP_COOKIE,
  TRUSTED_DEVICE_COOKIE,
  TRUSTED_DEVICE_MAX_AGE_SEC,
  buildCookieOptions,
  createTrustedDeviceAsync,
  isWeakPin,
} from "@/lib/auth/pinStore";
import { findAccountOnServer } from "@/lib/server/store";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const otpStepRaw = cookieStore.get(OTP_STEP_COOKIE)?.value;

  if (!otpStepRaw) {
    return NextResponse.json(
      { ok: false, error: "Please verify your email OTP first." },
      { status: 401 }
    );
  }

  let otpStep: { email: string; verifiedAt: number };
  try {
    otpStep = JSON.parse(decodeURIComponent(otpStepRaw)) as {
      email: string;
      verifiedAt: number;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Email verification expired. Please retry." },
      { status: 401 }
    );
  }

  let body: { pin?: string; confirmPin?: string };
  try {
    body = (await request.json()) as { pin?: string; confirmPin?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const pin = (body.pin ?? "").trim();
  const confirmPin = (body.confirmPin ?? "").trim();

  if (pin !== confirmPin) {
    return NextResponse.json(
      { ok: false, error: "PINs do not match." },
      { status: 400 }
    );
  }

  const weakReason = isWeakPin(pin);
  if (weakReason) {
    return NextResponse.json(
      { ok: false, error: weakReason },
      { status: 400 }
    );
  }

  const tStart = performance.now();
  const account = findAccountOnServer(otpStep.email);
  const tLookup = performance.now();
  if (!account || account.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Only approved members can set up a PIN." },
      { status: 403 }
    );
  }

  // Create async salted hash and store trusted device record (30 days)
  const device = await createTrustedDeviceAsync(account, pin);
  const tHash = performance.now();
  const now = Date.now();
  console.info("[setup-pin] ok", {
    lookupMs: Math.round(tLookup - tStart),
    hashMs: Math.round(tHash - tLookup),
    totalMs: Math.round(performance.now() - tStart),
  });

  const response = NextResponse.json({
    ok: true,
    user: {
      email: account.email,
      name: account.name,
      memberCode: account.memberCode,
      status: account.status,
      role: account.role,
    },
    lastActivityAt: now,
    redirectTo: account.role === "admin" ? "/admin" : "/directory",
  });

  // Set trusted device httpOnly cookie (30 days)
  response.cookies.set(
    TRUSTED_DEVICE_COOKIE,
    device.deviceId,
    buildCookieOptions(TRUSTED_DEVICE_MAX_AGE_SEC)
  );

  // Set session httpOnly cookie
  response.cookies.set(
    DEMO_SESSION_COOKIE,
    encodeURIComponent(
      JSON.stringify({
        email: account.email,
        phone: account.phone,
        name: account.name,
        memberCode: account.memberCode,
        status: account.status,
        role: account.role,
        lastEmailOtpAt: device.lastEmailOtpAt,
        sessionVersion: device.sessionVersion,
      })
    ),
    buildCookieOptions(60 * 60 * 24)
  );

  // Reset server inactivity timestamp so fresh login never immediately locks
  response.cookies.set(
    LAST_ACTIVITY_COOKIE,
    String(now),
    buildCookieOptions(60 * 60 * 24)
  );

  // Clear one-time OTP step cookie
  response.cookies.set(OTP_STEP_COOKIE, "", buildCookieOptions(0));

  return response;
}
