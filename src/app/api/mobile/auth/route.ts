import { NextResponse } from "next/server";
import {
  DUMMY_OTP_CODE,
  getAccountPin,
  isDemoOtpAllowed,
} from "@/lib/auth/pinStore";
import { issueMobileToken } from "@/lib/auth/requestUser";
import {
  findAccountOnServer,
  getApplicationByEmailOnServer,
  normEmail,
} from "@/lib/server/store";

export const dynamic = "force-dynamic";

// Lightweight server token map (persists during server uptime; swap to Supabase JWT when live)
declare global {
  // eslint-disable-next-line no-var
  var __samajMobileTokens:
    | Map<string, { email: string; memberCode: string; name: string; role: "member" | "admin" }>
    | undefined;
}

function getTokenMap() {
  if (!globalThis.__samajMobileTokens) {
    globalThis.__samajMobileTokens = new Map();
  }
  return globalThis.__samajMobileTokens;
}

export async function POST(request: Request) {
  let body: { action?: "send-otp" | "verify-otp"; email?: string; code?: string };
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
      { ok: false, status: "invalid", error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  if (body.action === "send-otp") {
    const account = findAccountOnServer(email);
    if (!account) {
      const app = getApplicationByEmailOnServer(email);
      if (app?.status === "pending") {
        return NextResponse.json(
          {
            ok: false,
            status: "pending",
            referenceCode: app.referenceCode,
            error: "Your request is waiting for approval.",
          },
          { status: 403 }
        );
      }
      if (app?.status === "rejected") {
        return NextResponse.json(
          {
            ok: false,
            status: "rejected",
            referenceCode: app.referenceCode,
            rejectionReason: app.rejectionReason,
            error: `Rejected: ${app.rejectionReason || "Changes needed."}`,
          },
          { status: 403 }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          status: "unregistered",
          error: "No account found for this email.",
        },
        { status: 404 }
      );
    }

    if (account.status !== "approved") {
      return NextResponse.json(
        {
          ok: false,
          status: "pending",
          error: "Your request is waiting for approval.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      email: account.email,
      name: account.name,
      role: account.role,
      memberCode: account.memberCode,
      mode: isDemoOtpAllowed() ? "demo" : "live",
    });
  }

  if (body.action === "verify-otp") {
    if (!isDemoOtpAllowed()) {
      return NextResponse.json(
        { ok: false, error: "Demo OTP is disabled in production." },
        { status: 403 }
      );
    }

    if ((body.code ?? "").trim() !== DUMMY_OTP_CODE) {
      return NextResponse.json(
        { ok: false, error: `Invalid OTP. Use demo code ${DUMMY_OTP_CODE}.` },
        { status: 401 }
      );
    }

    const account = findAccountOnServer(email);
    if (!account || account.status !== "approved") {
      return NextResponse.json(
        { ok: false, status: "unregistered", error: "Approved account not found." },
        { status: 403 }
      );
    }

    const token = issueMobileToken({
      email: account.email,
      memberCode: account.memberCode,
      name: account.name,
      role: account.role,
    });
    getTokenMap().set(token, {
      email: account.email,
      memberCode: account.memberCode,
      name: account.name,
      role: account.role,
    });

    const hasPin = Boolean(getAccountPin(account.email));
    return NextResponse.json({
      ok: true,
      token,
      hasPin,
      account: {
        email: account.email,
        name: account.name,
        memberCode: account.memberCode,
        status: "approved",
        role: account.role,
      },
    });
  }

  return NextResponse.json(
    { ok: false, error: "Invalid action." },
    { status: 400 }
  );
}
