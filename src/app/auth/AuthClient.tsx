"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Mail } from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  Input,
  Button,
  Badge,
} from "@/components";
import { PinKeypad } from "@/components/auth/PinKeypad";
import { useAuth } from "@/components/auth/AuthContext";

interface TrustedDeviceInfo {
  trusted: boolean;
  name?: string;
  email?: string;
  memberCode?: string;
  role?: "member" | "admin";
  attemptsRemaining?: number;
}

const DEMO_CHIPS = [
  { label: "Rajesh Agrawal", email: "admin@example.com", role: "Admin" },
  { label: "Kavita Goyal", email: "member@example.com", role: "Member" },
];

export function AuthClient({
  initialDevice = null,
}: {
  initialDevice?: TrustedDeviceInfo | null;
}) {
  const router = useRouter();
  const { setSessionUser } = useAuth();
  const [device, setDevice] = React.useState<TrustedDeviceInfo | null>(
    initialDevice?.trusted ? initialDevice : null
  );

  // Email login state
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState("");
  const [emailStatus, setEmailStatus] = React.useState<{
    status: "pending" | "rejected" | "unregistered";
    message: string;
    email: string;
  } | null>(null);
  const [sendingOtp, setSendingOtp] = React.useState(false);

  // Trusted device PIN state
  const [pin, setPin] = React.useState("");
  const [pinError, setPinError] = React.useState("");
  const [verifyingPin, setVerifyingPin] = React.useState(false);
  const [isLockedOut, setIsLockedOut] = React.useState(false);
  const [nextPath, setNextPath] = React.useState<string | null>(null);
  const [pinShake, setPinShake] = React.useState(0);

  // Prefetch the destination route while the user types their PIN so unlock is instant
  React.useEffect(() => {
    const dest =
      nextPath ||
      (device?.role === "admin" ? "/admin" : "/directory");
    router.prefetch(dest);
  }, [nextPath, device?.role, router]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setIsLockedOut(params.get("locked") === "1");
    const rawNext = params.get("next");
    if (rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")) {
      setNextPath(rawNext);
    }
  }, []);

  const handleSendEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes("@")) {
      setEmailError("Please enter your registered Gmail address.");
      return;
    }

    setSendingOtp(true);
    setEmailError("");
    setEmailStatus(null);
    try {
      const res = await fetch("/api/auth/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        status?: "pending" | "rejected" | "unregistered";
        error?: string;
      };
      if (!res.ok || !data.ok) {
        if (
          data.status === "pending" ||
          data.status === "rejected" ||
          data.status === "unregistered"
        ) {
          setEmailStatus({
            status: data.status,
            message:
              data.error ||
              (data.status === "pending"
                ? "Your request is waiting for approval."
                : "No account found for this email."),
            email: trimmed,
          });
        } else {
          setEmailError(data.error || "Unable to continue.");
        }
        return;
      }
      router.push(`/verify-otp?email=${encodeURIComponent(trimmed)}`);
    } catch {
      setEmailError("Unable to send verification code. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyPin = async (enteredPin: string) => {
    if (verifyingPin) return;
    setVerifyingPin(true);
    setPinError("");
    try {
      const res = await fetch("/api/auth/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: enteredPin, next: nextPath ?? undefined }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        locked?: boolean;
        requireEmailOtp?: boolean;
        email?: string;
        redirectTo?: string;
        lastActivityAt?: number;
        user?: {
          email?: string;
          name: string;
          memberCode: string;
          status: "approved" | "pending" | "rejected";
          role: "member" | "admin";
        };
        error?: string;
      };

      if (data.requireEmailOtp && data.email) {
        router.push(
          `/verify-otp?email=${encodeURIComponent(data.email)}&stepUp=1`
        );
        return;
      }

      if (!res.ok || !data.ok) {
        setPin("");
        setPinShake((k) => k + 1);
        setPinError(data.error || "Incorrect PIN.");
        if (data.locked) {
          setDevice(null);
        }
        return;
      }

      const now = data.lastActivityAt ?? Date.now();
      try {
        window.localStorage.setItem("samaj_last_activity_at", String(now));
      } catch {
        // Ignore storage errors.
      }
      if (data.user) {
        setSessionUser({
          phone: "",
          normalizedPhone: "",
          name: data.user.name,
          memberCode: data.user.memberCode,
          status: data.user.status,
          role: data.user.role,
          email: data.user.email,
        });
      }

      // Smooth SPA navigation (no full reload) to prefetched target
      const target =
        data.redirectTo ||
        nextPath ||
        (device?.role === "admin" ? "/admin" : "/directory");
      router.replace(target);
      router.refresh();
    } catch {
      setPin("");
      setPinShake((k) => k + 1);
      setPinError("Unable to verify PIN right now.");
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleForgetAndOtp = async (prefillEmail?: string) => {
    await fetch("/api/auth/forget-device", { method: "POST" }).catch(() => {});
    setDevice(null);
    setPin("");
    setPinError("");
    if (prefillEmail) {
      await fetch("/api/auth/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: prefillEmail }),
      }).catch(() => {});
      router.push(`/verify-otp?email=${encodeURIComponent(prefillEmail)}`);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <div className="shrink-0 [&_header]:h-[56px] [&_header]:min-h-[56px]">
        <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-3">
        <div className="w-full max-w-[420px]">
          {device?.trusted ? (
            /* TRUSTED DEVICE: User name + 4-digit PIN keypad (fits without scroll from 650px / 360x640) */
            <Card className="pin-card shadow-xs flex flex-col pin-stack">
              <div className="text-center space-y-1.5">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-primary font-bold text-[16px]">
                  {(device.name ?? "S").charAt(0)}
                </div>
                <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                  <Eyebrow className="text-muted text-[11px]">Trusted device</Eyebrow>
                  <Badge variant="primary">
                    {device.role === "admin" ? "Admin" : "Member"}
                  </Badge>
                </div>
                <h1 className="text-[22px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
                  {device.name}
                </h1>
                {isLockedOut ? (
                  <p className="rounded-lg border border-border bg-tint/60 px-2.5 py-1.5 text-[13px] font-medium text-primary whitespace-nowrap truncate">
                    Locked for inactivity. Enter your PIN.
                  </p>
                ) : (
                  <p className="text-[13px] text-muted">
                    Enter your 4-digit PIN to continue
                  </p>
                )}
              </div>

              <PinKeypad
                value={pin}
                onChange={(v) => {
                  setPin(v);
                  if (pinError) setPinError("");
                }}
                onComplete={handleVerifyPin}
                disabled={verifyingPin}
                errorShake={pinShake}
              />

              {verifyingPin ? (
                <p
                  className="flex items-center justify-center gap-2 text-[13px] font-medium text-primary"
                  role="status"
                >
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Verifying PIN...
                </p>
              ) : pinError ? (
                <p
                  className="text-center text-[13px] font-medium text-danger"
                  role="alert"
                >
                  {pinError}
                </p>
              ) : null}

              <div className="flex items-center justify-center gap-3 pt-2 border-t border-border text-[13px]">
                <button
                  type="button"
                  onClick={() => handleForgetAndOtp(device.email)}
                  className="min-h-[36px] px-2 font-semibold text-primary hover:underline cursor-pointer"
                >
                  Forgot PIN
                </button>
                <span className="text-border">·</span>
                <button
                  type="button"
                  onClick={() => handleForgetAndOtp()}
                  className="min-h-[36px] px-2 font-medium text-muted hover:text-ink hover:underline cursor-pointer"
                >
                  Use another account
                </button>
              </div>
            </Card>
          ) : (
            /* FIRST LOGIN / UNTRUSTED DEVICE: Registered Gmail address */
            <>
              <Card className="p-6 sm:p-8 shadow-xs">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-primary">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>

                <Eyebrow className="text-muted">Members only</Eyebrow>
                <h1 className="mt-2 text-[28px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
                  Welcome to the Samaj
                </h1>
                <p className="mt-2 text-[14px] leading-[1.6] text-muted">
                  Enter your registered Gmail address. Approved members and
                  admins only.
                </p>

                {pinError ? (
                  <div
                    className="mt-4 rounded-xl border border-[#F2CECA] bg-danger-tint px-4 py-3 text-[14px] font-medium text-danger"
                    role="alert"
                  >
                    {pinError}
                  </div>
                ) : null}

                {emailStatus ? (
                  <div
                    className={`mt-4 rounded-xl border px-4 py-3 text-[14px] space-y-2 ${
                      emailStatus.status === "rejected"
                        ? "border-[#F2CECA] bg-danger-tint text-danger"
                        : "border-border bg-tint text-ink"
                    }`}
                    role="status"
                  >
                    <p className="font-semibold">{emailStatus.message}</p>
                    {emailStatus.status === "pending" ? (
                      <Link
                        href={`/approval-pending?email=${encodeURIComponent(emailStatus.email)}`}
                        className="inline-block font-semibold text-primary underline underline-offset-2"
                      >
                        View application status
                      </Link>
                    ) : emailStatus.status === "rejected" ? (
                      <Link
                        href={`/request-membership?edit=1&email=${encodeURIComponent(emailStatus.email)}`}
                        className="inline-block font-semibold text-primary underline underline-offset-2"
                      >
                        Edit and resubmit
                      </Link>
                    ) : (
                      <Link
                        href={`/request-membership?email=${encodeURIComponent(emailStatus.email)}`}
                        className="inline-block font-semibold text-primary underline underline-offset-2"
                      >
                        Request membership
                      </Link>
                    )}
                  </div>
                ) : null}

                <form className="mt-6 space-y-4" onSubmit={handleSendEmailOtp}>
                  <Input
                    label="Registered email address"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError("");
                    }}
                    error={emailError}
                    required
                  />
                  <Button
                    type="submit"
                    fullWidth
                    isLoading={sendingOtp}
                    leftIcon={<Mail className="h-4 w-4" />}
                  >
                    Send email OTP
                  </Button>
                </form>

                <p className="mt-5 text-[14px] text-primary font-medium">
                  <Link href="/request-membership" className="hover:underline">
                    New to the Samaj? Request membership
                  </Link>
                </p>
              </Card>

              {/* Demo accounts helper */}
              <div className="rounded-2xl border border-border bg-surface/80 p-4 space-y-2.5">
                <p className="text-[14px] font-semibold uppercase text-muted">
                  Demo emails (OTP: 123456)
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {DEMO_CHIPS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setEmailError("");
                      }}
                      className="flex min-h-[44px] items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2 text-left text-[14px] hover:border-primary/40 hover:bg-tint/50 transition-colors cursor-pointer"
                    >
                      <span className="font-medium text-ink truncate">
                        {acc.email}
                      </span>
                      <span className="ml-2 shrink-0 text-[14px] font-semibold text-primary">
                        {acc.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
