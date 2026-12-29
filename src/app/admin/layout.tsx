import * as React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getServerSession } from "@/lib/auth/serverAuth";
import { Card, Eyebrow } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

/**
 * Server-side admin route protection for all /admin/* pages.
 * Runs exclusively on the server before any admin UI is rendered.
 */
export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader minimal badgeLabel="ADMIN ACCESS" />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <Card className="w-full max-w-[440px] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-primary">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <Eyebrow className="text-muted">Server-protected area</Eyebrow>
            <h1 className="mt-2 text-[26px] font-bold tracking-[-0.01em] text-ink">
              Admin sign in required
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Sign in with an approved admin account to access the Samaj admin
              panel.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/auth" className="block">
                <Button fullWidth>Sign in with mobile OTP</Button>
              </Link>
              <Link
                href="/"
                className="text-[14px] font-semibold text-primary hover:underline"
              >
                Return to Community home
              </Link>
            </div>
          </Card>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (session.user.status !== "approved" || session.user.role !== "admin") {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader minimal badgeLabel="RESTRICTED" />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <Card className="w-full max-w-[440px] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-tint text-danger">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <Eyebrow className="text-danger">Access denied</Eyebrow>
            <h1 className="mt-2 text-[26px] font-bold tracking-[-0.01em] text-ink">
              Admin role required
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Your account ({session.user.name}) does not have admin
              permissions. Contact the Samaj owner if you need access.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/directory" className="block">
                <Button fullWidth>Go to Member Portal</Button>
              </Link>
              <Link
                href="/auth"
                className="text-[14px] font-semibold text-primary hover:underline"
              >
                Switch account
              </Link>
            </div>
          </Card>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return <>{children}</>;
}
