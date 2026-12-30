"use client";

import * as React from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { SiteHeader, SiteFooter, Card, Eyebrow, Button } from "@/components";
import { PinKeypad } from "@/components/auth/PinKeypad";

export default function SetupPinPage() {
  const [step, setStep] = React.useState<"create" | "confirm">("create");
  const [firstPin, setFirstPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const handleFirstComplete = (pin: string) => {
    // Quick client UX feedback; server also validates
    if (/^(\d)\1{3}$/.test(pin)) {
      setError("Avoid repeated digits like 0000 or 1111.");
      setFirstPin("");
      return;
    }
    const d = pin.split("").map(Number);
    const isSeq =
      (d[1] === d[0] + 1 && d[2] === d[1] + 1 && d[3] === d[2] + 1) ||
      (d[1] === d[0] - 1 && d[2] === d[1] - 1 && d[3] === d[2] - 1);
    if (isSeq) {
      setError("Avoid sequential PINs like 1234 or 4321.");
      setFirstPin("");
      return;
    }
    setError("");
    setStep("confirm");
  };

  const handleConfirmComplete = async (enteredConfirm: string) => {
    if (enteredConfirm !== firstPin) {
      setError("PINs do not match. Please try again.");
      setConfirmPin("");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/auth/setup-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: firstPin, confirmPin: enteredConfirm }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        lastActivityAt?: number;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to save PIN.");
        setFirstPin("");
        setConfirmPin("");
        setStep("create");
        return;
      }

      try {
        window.localStorage.setItem(
          "samaj_last_activity_at",
          String(data.lastActivityAt ?? Date.now())
        );
      } catch {
        // Ignore storage errors.
      }

      // Hard navigation so server layout reads the new httpOnly cookies immediately
      window.location.href = data.redirectTo || "/directory";
    } catch {
      setError("Unable to save PIN. Please try again.");
      setConfirmPin("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <div className="shrink-0 [&_header]:h-[56px] [&_header]:min-h-[56px]">
        <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-3">
        <Card className="pin-card w-full max-w-[420px] shadow-xs flex flex-col pin-stack">
          <div className="text-center space-y-1.5">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <Eyebrow className="text-muted text-[11px]">
              {step === "create" ? "Step 1 of 2" : "Step 2 of 2"}
            </Eyebrow>
            <h1 className="text-[22px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
              {step === "create" ? "Create a 4-digit PIN" : "Confirm your PIN"}
            </h1>
            <p className="text-[13px] leading-[1.4] text-muted">
              {step === "create"
                ? "Avoid easy PINs like 0000, 1111 or 1234."
                : "Re-enter your 4-digit PIN to confirm."}
            </p>
          </div>

          <PinKeypad
            value={step === "create" ? firstPin : confirmPin}
            onChange={(v) => {
              if (error) setError("");
              if (step === "create") setFirstPin(v);
              else setConfirmPin(v);
            }}
            onComplete={
              step === "create" ? handleFirstComplete : handleConfirmComplete
            }
            disabled={saving}
          />

          {saving ? (
            <p
              className="flex items-center justify-center gap-2 text-[13px] font-medium text-primary"
              role="status"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving PIN...
            </p>
          ) : error ? (
            <p
              className="text-center text-[13px] font-medium text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          {step === "confirm" ? (
            <div className="pt-2 border-t border-border text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep("create");
                  setFirstPin("");
                  setConfirmPin("");
                  setError("");
                }}
              >
                Start over
              </Button>
            </div>
          ) : null}
        </Card>
      </main>
    </div>
  );
}
