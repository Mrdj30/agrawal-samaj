import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  TRUSTED_DEVICE_COOKIE,
  getTrustedDevice,
  hashPin,
  isWeakPin,
  verifyPinHash,
} from "@/lib/auth/pinStore";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const device = getTrustedDevice(deviceId);

  if (!device) {
    return NextResponse.json(
      { ok: false, error: "Please verify with email OTP on this device first." },
      { status: 401 }
    );
  }

  let body: { currentPin?: string; newPin?: string; confirmPin?: string };
  try {
    body = (await request.json()) as {
      currentPin?: string;
      newPin?: string;
      confirmPin?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  if (!verifyPinHash(body.currentPin ?? "", device.pinSalt, device.pinHash)) {
    return NextResponse.json(
      { ok: false, error: "Current PIN is incorrect." },
      { status: 401 }
    );
  }

  const newPin = (body.newPin ?? "").trim();
  if (newPin !== (body.confirmPin ?? "").trim()) {
    return NextResponse.json(
      { ok: false, error: "New PINs do not match." },
      { status: 400 }
    );
  }

  const weakReason = isWeakPin(newPin);
  if (weakReason) {
    return NextResponse.json(
      { ok: false, error: weakReason },
      { status: 400 }
    );
  }

  const { salt, hash } = hashPin(newPin);
  device.pinSalt = salt;
  device.pinHash = hash;
  device.failedAttempts = 0;

  return NextResponse.json({ ok: true });
}
