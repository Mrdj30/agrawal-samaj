import { NextResponse } from "next/server";
import {
  isDemoOtpAllowed,
} from "@/lib/auth/pinStore";
import {
  findAccountOnServer,
  getApplicationByEmailOnServer,
} from "@/lib/server/store";
import { createClient } from "@/lib/supabase/server";

const isSupabaseLive = () =>
  process.env.NEXT_PUBLIC_DATA_MODE === "supabase" &&
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  // Real Supabase Email OTP mode (shared with /mobile app)
  if (isSupabaseLive()) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
        },
      });
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        email,
        mode: "supabase",
      });
    } catch (err) {
      return NextResponse.json(
        {
          ok: false,
          error:
            err instanceof Error ? err.message : "Failed to send email OTP.",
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

  // Demo mode: OTP is simulated as 123456; no email is actually sent.
  return NextResponse.json({
    ok: true,
    email: account.email,
    name: account.name,
    mode: "demo",
  });
}
