import { NextResponse } from "next/server";
import {
  MAX_PIN_ATTEMPTS,
  getAccountPin,
  hashPinAsync,
  isWeakPin,
  recordAccountPinFailure,
  resetAccountPinFailures,
  saveAccountPin,
  verifyPinHashAsync,
} from "@/lib/auth/pinStore";
import { findAccountOnServer, normEmail } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/**
 * Unified server-side PIN API shared across website and /mobile app.
 * - Stores ONLY a salted scrypt hash in /data/samaj-db.json (`accountPins`).
 * - Enforces ONE PIN per account across platforms.
 * - Tracks 5 wrong attempts GLOBALLY across devices.
 * - Never deletes the PIN when logging out on one device.
 */
export async function POST(request: Request) {
  let body: {
    action?: "setup" | "verify" | "change";
    email?: string;
    pin?: string;
    currentPin?: string;
    newPin?: string;
    confirmPin?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const email = normEmail(body.email ?? "");
  if (!email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Valid email is required." },
      { status: 400 }
    );
  }

  const tStart = performance.now();
  const account = findAccountOnServer(email);
  const tLookup = performance.now();
  if (!account || account.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Approved account not found." },
      { status: 403 }
    );
  }

  if (body.action === "setup") {
    const pin = (body.pin ?? "").trim();
    const confirmPin = (body.confirmPin ?? pin).trim();
    if (pin !== confirmPin) {
      return NextResponse.json(
        { ok: false, error: "PINs do not match." },
        { status: 400 }
      );
    }
    const weak = isWeakPin(pin);
    if (weak) {
      return NextResponse.json({ ok: false, error: weak }, { status: 400 });
    }
    const { salt, hash } = await hashPinAsync(pin);
    const tHash = performance.now();
    saveAccountPin(email, salt, hash);
    console.info("[mobile/pin setup] ok", {
      lookupMs: Math.round(tLookup - tStart),
      hashMs: Math.round(tHash - tLookup),
      totalMs: Math.round(performance.now() - tStart),
    });
    return NextResponse.json({ ok: true, email, hasPin: true });
  }

  if (body.action === "verify") {
    const stored = getAccountPin(email);
    if (!stored) {
      return NextResponse.json(
        {
          ok: false,
          locked: true,
          attemptsRemaining: 0,
          error: "No PIN set yet. Please verify with email OTP.",
        },
        { status: 401 }
      );
    }
    const pin = (body.pin ?? "").trim();
    const ok = await verifyPinHashAsync(pin, stored.salt, stored.hash);
    const tHash = performance.now();
    if (!ok) {
      const fail = recordAccountPinFailure(email);
      console.info("[mobile/pin verify] failed", {
        lookupMs: Math.round(tLookup - tStart),
        hashMs: Math.round(tHash - tLookup),
        totalMs: Math.round(performance.now() - tStart),
      });
      return NextResponse.json(
        {
          ok: false,
          locked: fail.locked,
          attemptsRemaining: fail.remaining,
          error: fail.locked
            ? `${MAX_PIN_ATTEMPTS} wrong attempts across devices. Please sign in with email OTP again.`
            : `Incorrect PIN. ${fail.remaining} ${fail.remaining === 1 ? "attempt" : "attempts"} remaining.`,
        },
        { status: fail.locked ? 403 : 401 }
      );
    }
    setImmediate(() => {
      try {
        resetAccountPinFailures(email);
      } catch {
        // Non-blocking cleanup
      }
    });
    console.info("[mobile/pin verify] ok", {
      lookupMs: Math.round(tLookup - tStart),
      hashMs: Math.round(tHash - tLookup),
      totalMs: Math.round(performance.now() - tStart),
    });
    return NextResponse.json({
      ok: true,
      locked: false,
      attemptsRemaining: MAX_PIN_ATTEMPTS,
      account: {
        email: account.email,
        name: account.name,
        memberCode: account.memberCode,
        status: "approved",
        role: account.role,
      },
    });
  }

  if (body.action === "change") {
    const stored = getAccountPin(email);
    if (!stored) {
      return NextResponse.json(
        { ok: false, error: "No existing PIN found." },
        { status: 404 }
      );
    }
    if (!(await verifyPinHashAsync((body.currentPin ?? "").trim(), stored.salt, stored.hash))) {
      return NextResponse.json(
        { ok: false, error: "Current PIN is incorrect." },
        { status: 401 }
      );
    }
    const newPin = (body.newPin ?? "").trim();
    const confirmPin = (body.confirmPin ?? "").trim();
    if (newPin !== confirmPin) {
      return NextResponse.json(
        { ok: false, error: "New PINs do not match." },
        { status: 400 }
      );
    }
    const weak = isWeakPin(newPin);
    if (weak) {
      return NextResponse.json({ ok: false, error: weak }, { status: 400 });
    }
    const { salt, hash } = await hashPinAsync(newPin);
    saveAccountPin(email, salt, hash);
    return NextResponse.json({ ok: true, message: "PIN updated across all devices." });
  }

  return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
}
