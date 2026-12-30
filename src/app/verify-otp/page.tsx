"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  OtpInput,
  Button,
} from "@/components";

function VerifyEmailOtpContent() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params?.get("email") ?? "";
  const isStepUp = params?.get("stepUp") === "1";

  const [otp, setOtp] = React.useState("");
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(24);

  React.useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 6) {
      setError("Enter the 6-digit email verification code.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp, stepUp: isStepUp }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        hasExistingPin?: boolean;
        lastActivityAt?: number;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid code. Use the demo OTP 123456.");
        return;
      }

      // Reset client inactivity clock immediately so InactivityLockGuard never
      // kicks a freshly signed-in user back to /auth?locked=1.
      const now = data.lastActivityAt ?? Date.now();
      try {
        window.localStorage.setItem("samaj_last_activity_at", String(now));
      } catch {
        // Ignore storage errors.
      }

      if (isStepUp || data.hasExistingPin) {
        // Hard navigation so server layout hydrates the new httpOnly session cookies immediately.
        window.location.href = data.redirectTo || "/directory";
      } else {
        router.push("/setup-pin");
      }
    } catch {
      setError("Unable to verify code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-[440px] p-6 sm:p-8 shadow-xs">
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-primary">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>

      <Eyebrow className="text-muted">Email verification</Eyebrow>
      <h1 className="mt-2 text-[28px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
        Enter verification code
      </h1>
      <p className="mt-2 text-[14px] leading-[1.6] text-muted">
        We sent a 6-digit code to{" "}
        <strong className="font-semibold text-ink">
          {email || "your Gmail address"}
        </strong>
        .
      </p>

      <div className="mt-4 rounded-xl border border-[#EBD5DC] bg-tint px-4 py-3 text-[14px] text-ink">
        Demo mode: use email OTP{" "}
        <strong className="font-mono font-semibold text-primary">123456</strong>
      </div>

      <form className="mt-6 space-y-5" onSubmit={handleVerify}>
        <OtpInput
          label="6-digit email OTP"
          value={otp}
          onChange={(val) => {
            setOtp(val);
            if (error) setError("");
          }}
        />
        {error ? (
          <p className="text-[14px] font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" fullWidth isLoading={submitting}>
          Verify email OTP
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-3 text-[14px] text-muted">
        {secondsLeft > 0 ? (
          <span>
            Resend code in 00:{String(secondsLeft).padStart(2, "0")}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setSecondsLeft(24)}
            className="font-semibold text-primary hover:underline cursor-pointer"
          >
            Resend code
          </button>
        )}
        <span aria-hidden="true">·</span>
        <Link
          href="/auth"
          className="font-semibold text-primary hover:underline"
        >
          Change email
        </Link>
      </div>
    </Card>
  );
}

export default function VerifyOtpPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-12">
        <React.Suspense
          fallback={
            <Card className="w-full max-w-[440px] p-8 text-center text-[14px] text-muted">
              Loading verification...
            </Card>
          }
        >
          <VerifyEmailOtpContent />
        </React.Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
