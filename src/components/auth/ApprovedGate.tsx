"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Lock } from "lucide-react";
import { useAuth } from "./AuthContext";
import { Card, Eyebrow } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

/**
 * Ensures only approved members can view protected community routes.
 * - Unauthenticated users are prompted to sign in via /auth.
 * - Pending users are sent to /approval-pending.
 */
export function ApprovedGate({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!hydrated) return;
    if (user && user.status === "pending") {
      router.replace("/approval-pending");
    }
  }, [user, hydrated, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />
        <main className="flex flex-1 items-center justify-center p-6">
          <div className="text-[14px] text-muted">Checking member access...</div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <Card className="w-full max-w-[440px] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-primary">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <Eyebrow className="text-muted">Members only</Eyebrow>
            <h1 className="mt-2 text-[26px] font-bold tracking-[-0.01em] text-ink">
              Sign in required
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Only approved members of Akola Agrawal Samaj can access this
              section. Sign in with your registered mobile number.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/auth" className="block">
                <Button fullWidth>Sign in with mobile OTP</Button>
              </Link>
              <Link
                href="/request-membership"
                className="text-[14px] font-semibold text-primary hover:underline"
              >
                New to the Samaj? Request membership
              </Link>
            </div>
          </Card>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (user.status === "pending") {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <Card className="w-full max-w-[440px] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-saffron-tint text-warning-text">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <Eyebrow className="text-muted">Request received</Eyebrow>
            <h1 className="mt-2 text-[26px] font-bold tracking-[-0.01em] text-ink">
              Approval pending
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Your membership request is being reviewed by the Samaj team.
            </p>
            <Link href="/approval-pending" className="mt-6 block">
              <Button fullWidth variant="secondary">
                View request status
              </Button>
            </Link>
          </Card>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return <>{children}</>;
}
