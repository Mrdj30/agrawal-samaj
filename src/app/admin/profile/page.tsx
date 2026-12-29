"use client";

import * as React from "react";
import { CheckCircle2, KeyRound, LogOut, ShieldCheck } from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { useAuth } from "@/components/auth/AuthContext";

export default function AdminProfilePage() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = React.useState<"profile" | "security">(
    "profile"
  );

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "security") setActiveTab("security");
  }, []);

  const [currentPin, setCurrentPin] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [pinMsg, setPinMsg] = React.useState("");
  const [pinErr, setPinErr] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErr("");
    setPinMsg("");
    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin, newPin, confirmPin }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPinErr(data.error || "Unable to update PIN.");
        return;
      }
      setPinMsg("Admin PIN updated successfully.");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
    } catch {
      setPinErr("Unable to update PIN right now.");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOutAll = async () => {
    await fetch("/api/auth/signout-all", { method: "POST" }).catch(() => {});
    signOut();
    window.location.href = "/auth";
  };

  const adminName = user?.name || "Samaj Administrator";
  const adminEmail =
    (user as { email?: string } | null)?.email || "admin@example.com";

  return (
    <AdminShell>
      <div className="space-y-6 max-w-[720px]">
        <div>
          <Eyebrow>Admin account</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Admin profile
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Separate administrator account — no family record, member ID, or
            blood group.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Admin profile sections"
          className="flex items-center gap-6 border-b border-border text-[14px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profile"}
            onClick={() => setActiveTab("profile")}
            className={`-mb-px min-h-[44px] border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
              activeTab === "profile"
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Admin profile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "security"}
            onClick={() => setActiveTab("security")}
            className={`-mb-px min-h-[44px] border-b-2 pb-2 font-semibold transition-colors cursor-pointer ${
              activeTab === "security"
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Account & security
          </button>
        </div>

        {activeTab === "profile" ? (
          <Card className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white font-bold text-[16px]">
                {adminName
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-ink">{adminName}</h2>
                <div className="mt-0.5 flex items-center gap-2">
                  <Badge variant="primary">Owner Admin</Badge>
                </div>
              </div>
            </div>

            <div className="divide-y divide-border border-t border-b border-border text-[14px]">
              <div className="py-3.5">
                <p className="font-semibold text-ink">Full name</p>
                <p className="text-muted">{adminName}</p>
              </div>
              <div className="py-3.5">
                <p className="font-semibold text-ink">Admin login email</p>
                <p className="text-muted">{adminEmail}</p>
              </div>
              <div className="py-3.5">
                <p className="font-semibold text-ink">Role</p>
                <p className="text-muted flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  Owner admin (manages admin accounts in Roles & permissions)
                </p>
              </div>
            </div>
            <p className="text-[13px] text-muted">
              Admin accounts are excluded from member, family, birthday, and
              blood donor counts. To participate as a community member, use a
              separate member email.
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            {pinMsg ? (
              <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-3.5 text-[14px] font-semibold text-success flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {pinMsg}
              </div>
            ) : null}

            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="text-[16px] font-bold text-ink">
                  Change admin PIN
                </h2>
              </div>
              <form onSubmit={handleChangePin} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Current PIN"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={currentPin}
                    onChange={(e) =>
                      setCurrentPin(e.target.value.replace(/\D/g, ""))
                    }
                    required
                  />
                  <Input
                    label="New PIN"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={newPin}
                    onChange={(e) =>
                      setNewPin(e.target.value.replace(/\D/g, ""))
                    }
                    required
                  />
                  <Input
                    label="Confirm PIN"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={confirmPin}
                    onChange={(e) =>
                      setConfirmPin(e.target.value.replace(/\D/g, ""))
                    }
                    required
                  />
                </div>
                {pinErr ? (
                  <p className="text-[14px] font-medium text-danger" role="alert">
                    {pinErr}
                  </p>
                ) : null}
                <Button type="submit" isLoading={saving}>
                  Save new PIN
                </Button>
              </form>
            </Card>

            <Card className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-[15px] font-semibold text-danger flex items-center gap-2">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out of all devices
                </p>
                <p className="text-[14px] text-muted">
                  Removes trusted PIN access on all browsers.
                </p>
              </div>
              <Button variant="danger" onClick={handleSignOutAll}>
                Sign out everywhere
              </Button>
            </Card>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
