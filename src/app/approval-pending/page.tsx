"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  Badge,
  Button,
} from "@/components";
import { useAuth } from "@/components/auth/AuthContext";
import {
  getLatestApplication,
  subscribeApplications,
  type MembershipApplication,
} from "@/lib/data/membershipApplications";

export default function ApprovalPendingPage() {
  const { pendingRequest, user, signOut } = useAuth();
  const [app, setApp] = React.useState<MembershipApplication | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email")?.trim().toLowerCase() ?? "";

    const syncLocal = () => {
      const local = getLatestApplication();
      if (local) setApp(local);
    };
    syncLocal();

    if (emailParam || getLatestApplication()?.email) {
      const lookupEmail = emailParam || getLatestApplication()!.email;
      fetch(`/api/membership/status?email=${encodeURIComponent(lookupEmail)}`, {
        cache: "no-store",
      })
        .then((r) => r.json())
        .then((data: { ok?: boolean; application?: MembershipApplication }) => {
          if (data.ok && data.application) {
            setApp(data.application);
          }
        })
        .catch(() => {});
    }

    return subscribeApplications(syncLocal);
  }, []);

  const referenceCode =
    app?.referenceCode || pendingRequest?.referenceCode || user?.memberCode || "M-1042";
  const status = app?.status ?? "pending";

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader minimal badgeLabel="PRIVATE ACCESS" />

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-[460px] p-8 shadow-xs">
          <div
            className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${
              status === "approved"
                ? "bg-success-tint text-success"
                : status === "rejected"
                ? "bg-danger-tint text-danger"
                : "bg-tint text-primary"
            }`}
          >
            {status === "approved" ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : status === "rejected" ? (
              <XCircle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Clock className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <Eyebrow className="text-muted">
            {status === "approved"
              ? "Welcome to the Samaj"
              : status === "rejected"
              ? "Revision requested"
              : "Request received"}
          </Eyebrow>
          <h1 className="mt-2 text-[30px] font-bold tracking-[-0.01em] leading-tight text-ink">
            {status === "approved"
              ? "Membership approved"
              : status === "rejected"
              ? "Changes needed"
              : "Approval pending"}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            {status === "approved"
              ? "Your account and family record have been created from your submitted details. Sign in to set your 4-digit PIN."
              : status === "rejected"
              ? "Please review the reason below, update your details, and resubmit for approval."
              : "Your membership request is with the Samaj team. You cannot access member pages until approved."}
          </p>

          <div className="mt-5 space-y-2.5">
            <Badge
              variant={
                status === "approved"
                  ? "success"
                  : status === "rejected"
                  ? "danger"
                  : "saffron"
              }
              uppercase
            >
              {status === "approved"
                ? "Approved"
                : status === "rejected"
                ? "Rejected"
                : "Pending review"}
            </Badge>
            <p className="text-[14px] font-medium text-ink">
              Reference:{" "}
              <span className="font-mono font-semibold">{referenceCode}</span>
              {app?.memberCode ? (
                <span> · Member ID: {app.memberCode}</span>
              ) : null}
            </p>
            {app?.fullName ? (
              <p className="text-[14px] text-muted">
                Applicant: {app.fullName} · {app.gotra} gotra · {app.city}
              </p>
            ) : pendingRequest?.fullName ? (
              <p className="text-[14px] text-muted">
                Applicant: {pendingRequest.fullName} · {pendingRequest.gotra}{" "}
                gotra
              </p>
            ) : null}

            {status === "rejected" && app?.rejectionReason ? (
              <div className="rounded-xl border border-[#F2CECA] bg-danger-tint px-4 py-3 text-[14px] text-danger">
                <strong>Reason:</strong> {app.rejectionReason}
              </div>
            ) : null}
          </div>

          <div className="mt-7 space-y-3">
            {status === "rejected" ? (
              <Link href="/request-membership?edit=1" className="block">
                <Button fullWidth>Edit & resubmit application</Button>
              </Link>
            ) : status === "approved" ? (
              <Link href="/auth" className="block">
                <Button fullWidth>Set PIN & sign in</Button>
              </Link>
            ) : null}
            <Link
              href="/auth"
              onClick={() => signOut()}
              className="block"
            >
              <Button fullWidth variant={status === "pending" ? "primary" : "outline"}>
                Back to sign in
              </Button>
            </Link>
          </div>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}
