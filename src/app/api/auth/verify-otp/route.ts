import { NextResponse } from "next/server";
import {
  DUMMY_OTP_CODE,
  findDemoAccount,
  normalizeIndianPhone,
} from "@/lib/auth/demoAuth";
import {
  DEMO_SESSION_COOKIE,
  isDemoOtpAllowed,
} from "@/lib/auth/serverAuth";

export async function POST(request: Request) {
  if (!isDemoOtpAllowed()) {
    return NextResponse.json(
      {
        ok: false,
        error: "Demo OTP login is disabled in production. Use Supabase Auth.",
      },
      { status: 403 }
    );
  }

  let body: { phone?: string; code?: string };
  try {
    body = (await request.json()) as { phone?: string; code?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const phone = body.phone?.trim() ?? "";
  const code = body.code?.trim() ?? "";

  if (normalizeIndianPhone(phone).length < 10) {
    return NextResponse.json(
      { ok: false, error: "Valid 10-digit mobile number is required." },
      { status: 400 }
    );
  }

  if (code !== DUMMY_OTP_CODE) {
    return NextResponse.json(
      { ok: false, error: `Invalid code. Use the demo OTP ${DUMMY_OTP_CODE}.` },
      { status: 401 }
    );
  }

  const account = findDemoAccount(phone);
  if (!account) {
    return NextResponse.json({
      ok: true,
      status: "unregistered",
      user: null,
    });
  }

  const response = NextResponse.json({
    ok: true,
    status: account.status,
    user: {
      memberCode: account.memberCode,
      name: account.name,
      status: account.status,
      role: account.role,
      // Intentionally omit raw private phone from general response payloads
    },
  });

  response.cookies.set(
    DEMO_SESSION_COOKIE,
    encodeURIComponent(JSON.stringify(account)),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    }
  );

  return response;
}
