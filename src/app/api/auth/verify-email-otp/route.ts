import { NextResponse } from "next/server";
import {
  DEMO_SESSION_COOKIE,
  DUMMY_OTP_CODE,
  OTP_STEP_COOKIE,
  TRUSTED_DEVICE_COOKIE,
  buildCookieOptions,
  createTrustedDeviceFromExistingPin,
  getSessionVersion,
  getTrustedDevice,
  isDemoOtpAllowed,
  LAST_ACTIVITY_COOKIE,
  TRUSTED_DEVICE_MAX_AGE_SEC,
} from "@/lib/auth/pinStore";
import { findAccountOnServer } from "@/lib/server/store";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

const isSupabaseLive = () =>
  process.env.NEXT_PUBLIC_DATA_MODE === "supabase" &&
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

export async function POST(request: Request) {
  let body: { email?: string; code?: string; stepUp?: boolean };
  try {
    body = (await request.json()) as {
      email?: string;
      code?: string;
      stepUp?: boolean;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const code = (body.code ?? "").trim();

  // Real Supabase Email OTP verification (same accounts as /mobile)
  if (isSupabaseLive()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "email",
      });
      if (error || !data.user) {
        return NextResponse.json(
          { ok: false, error: error?.message || "Invalid or expired OTP code." },
          { status: 401 }
        );
      }

      // Link auth.users row to matching pre-registered member record if needed
      await supabase.rpc("claim_my_member_record");

      const { data: member } = await supabase
        .from("members")
        .select("id, member_code, full_name, status")
        .eq("auth_user_id", data.user.id)
        .maybeSingle();

      if (!member) {
        return NextResponse.json({
          ok: true,
          email,
          mode: "supabase",
          status: "unregistered",
          redirectTo: "/request-membership",
        });
      }

      if (member.status !== "approved") {
        return NextResponse.json({
          ok: true,
          email,
          name: member.full_name,
          mode: "supabase",
          status: member.status,
          redirectTo: "/approval-pending",
        });
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("member_id", member.id);

      const isAdmin = Array.isArray(roles) && roles.length > 0;

      return NextResponse.json({
        ok: true,
        email,
        name: member.full_name,
        memberCode: member.member_code,
        role: isAdmin ? "admin" : "member",
        mode: "supabase",
        redirectTo: isAdmin ? "/admin" : "/directory",
      });
    } catch (err) {
      return NextResponse.json(
        {
          ok: false,
          error: err instanceof Error ? err.message : "Verification failed.",
        },
        { status: 500 }
      );
    }
  }

  if (!isDemoOtpAllowed()) {
    return NextResponse.json(
      { ok: false, error: "Demo email OTP is disabled in production." },
      { status: 403 }
    );
  }

  if (code !== DUMMY_OTP_CODE) {
    return NextResponse.json(
      { ok: false, error: `Invalid code. Use the demo OTP ${DUMMY_OTP_CODE}.` },
      { status: 401 }
    );
  }

  const account = findAccountOnServer(email);
  if (!account || account.status !== "approved") {
    return NextResponse.json(
      { ok: false, error: "Only approved members can sign in." },
      { status: 403 }
    );
  }

  // If this is a trusted-device step-up verification (e.g. admin 24h refresh or before bulk send)
  const cookieStore = await cookies();
  const existingDeviceId = cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value;
  const existingDevice = getTrustedDevice(existingDeviceId);
  if (existingDevice && existingDevice.email === account.email.toLowerCase()) {
    existingDevice.lastEmailOtpAt = Date.now();
    existingDevice.failedAttempts = 0;
  }

  const now = Date.now();
  const existingReTrusted =
    !body.stepUp ? createTrustedDeviceFromExistingPin(account) : null;
  const skipPinSetup = Boolean(existingReTrusted || body.stepUp);
  const destination = account.role === "admin" ? "/admin" : "/directory";

  const response = NextResponse.json({
    ok: true,
    email: account.email,
    name: account.name,
    role: account.role,
    hasExistingPin: Boolean(existingReTrusted),
    hasTrustedDevice: Boolean(
      existingReTrusted ||
        (existingDevice && existingDevice.email === account.email.toLowerCase())
    ),
    lastActivityAt: now,
    redirectTo: skipPinSetup ? destination : "/setup-pin",
  });

  // Short-lived httpOnly cookie authorizing PIN setup if needed
  response.cookies.set(
    OTP_STEP_COOKIE,
    encodeURIComponent(
      JSON.stringify({ email: account.email, verifiedAt: now })
    ),
    buildCookieOptions(60 * 15)
  );

  if (existingReTrusted) {
    response.cookies.set(
      TRUSTED_DEVICE_COOKIE,
      existingReTrusted.deviceId,
      buildCookieOptions(TRUSTED_DEVICE_MAX_AGE_SEC)
    );
  }

  // Set active session immediately if user already has a PIN (no need to create a new PIN)
  if (skipPinSetup) {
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
          lastEmailOtpAt: now,
          sessionVersion: getSessionVersion(account.email),
        })
      ),
      buildCookieOptions(60 * 60 * 24)
    );
    response.cookies.set(
      LAST_ACTIVITY_COOKIE,
      String(now),
      buildCookieOptions(60 * 60 * 24)
    );
  }

  return response;
}
