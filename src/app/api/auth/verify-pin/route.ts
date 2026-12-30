import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_EMAIL_OTP_MAX_AGE_MS,
  DEMO_SESSION_COOKIE,
  LAST_ACTIVITY_COOKIE,
  MAX_PIN_ATTEMPTS,
  TRUSTED_DEVICE_COOKIE,
  buildCookieOptions,
  getAccountPin,
  getTrustedDevice,
  recordAccountPinFailure,
  removeTrustedDevice,
  resetAccountPinFailures,
  sanitizeReturnPath,
  verifyPinHashAsync,
} from "@/lib/auth/pinStore";
import { findAccountOnServer } from "@/lib/server/store";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const device = getTrustedDevice(deviceId);

  if (!device) {
    const res = NextResponse.json(
      {
        ok: false,
        locked: true,
        error: "This device is no longer trusted. Please verify with email OTP.",
      },
      { status: 401 }
    );
    res.cookies.set(TRUSTED_DEVICE_COOKIE, "", buildCookieOptions(0));
    return res;
  }

  let body: { pin?: string; next?: string };
  try {
    body = (await request.json()) as { pin?: string; next?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const pin = (body.pin ?? "").trim();
  if (!/^\d{4}$/.test(pin)) {
    return NextResponse.json(
      { ok: false, error: "Enter your 4-digit PIN." },
      { status: 400 }
    );
  }

  const tStart = performance.now();
  // Always verify against the single shared server-side account PIN hash (async, non-blocking)
  const sharedPin = getAccountPin(device.email);
  const tLookup = performance.now();
  const valid = sharedPin
    ? await verifyPinHashAsync(pin, sharedPin.salt, sharedPin.hash)
    : await verifyPinHashAsync(pin, device.pinSalt, device.pinHash);
  const tHash = performance.now();

  if (!valid) {
    const fail = recordAccountPinFailure(device.email);
    device.failedAttempts = fail.failedAttempts;
    console.info("[verify-pin] failed", {
      lookupMs: Math.round(tLookup - tStart),
      hashMs: Math.round(tHash - tLookup),
      totalMs: Math.round(performance.now() - tStart),
    });

    if (fail.locked) {
      removeTrustedDevice(device.deviceId);
      const res = NextResponse.json(
        {
          ok: false,
          locked: true,
          attemptsRemaining: 0,
          error:
            `${MAX_PIN_ATTEMPTS} wrong attempts reached across devices. Device trust has been removed — please sign in with email OTP.`,
        },
        { status: 403 }
      );
      res.cookies.set(TRUSTED_DEVICE_COOKIE, "", buildCookieOptions(0));
      return res;
    }

    return NextResponse.json(
      {
        ok: false,
        locked: false,
        attemptsRemaining: fail.remaining,
        error: `Incorrect PIN. ${fail.remaining} ${fail.remaining === 1 ? "attempt" : "attempts"} remaining.`,
      },
      { status: 401 }
    );
  }

  // PIN verified! Reset global failed counter AFTER sending response so disk I/O never blocks unlock.
  device.failedAttempts = 0;
  setImmediate(() => {
    try {
      resetAccountPinFailures(device.email);
    } catch {
      // Non-blocking cleanup
    }
  });

  const account = findAccountOnServer(device.email);
  if (!account || account.status !== "approved") {
    removeTrustedDevice(device.deviceId);
    const res = NextResponse.json(
      { ok: false, locked: true, error: "Only approved members can log in." },
      { status: 403 }
    );
    res.cookies.set(TRUSTED_DEVICE_COOKIE, "", buildCookieOptions(0));
    return res;
  }

  // Admins must re-verify email OTP every 24 hours
  const needsAdminOtp =
    account.role === "admin" &&
    Date.now() - device.lastEmailOtpAt > ADMIN_EMAIL_OTP_MAX_AGE_MS;

  if (needsAdminOtp) {
    return NextResponse.json({
      ok: true,
      requireEmailOtp: true,
      email: account.email,
      message: "For security, admins must verify email OTP every 24 hours.",
    });
  }

  const defaultDest = account.role === "admin" ? "/admin" : "/directory";
  const safeNext = sanitizeReturnPath(body.next);
  const now = Date.now();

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
    redirectTo: safeNext ?? defaultDest,
  });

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

  response.cookies.set(
    LAST_ACTIVITY_COOKIE,
    String(now),
    buildCookieOptions(60 * 60 * 24)
  );

  console.info("[verify-pin] ok", {
    lookupMs: Math.round(tLookup - tStart),
    hashMs: Math.round(tHash - tLookup),
    totalMs: Math.round(performance.now() - tStart),
  });

  return response;
}
