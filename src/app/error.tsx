"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Card, Eyebrow } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <Card className="w-full max-w-[440px] p-8 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-tint text-danger">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <Eyebrow className="text-danger">Something went wrong</Eyebrow>
        <h1 className="mt-2 text-[24px] font-bold tracking-[-0.01em] text-ink">
          Unable to load this page
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          {error.message || "An unexpected error occurred. Please try again."}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button onClick={() => reset()} fullWidth>
            Try again
          </Button>
          <Link
            href="/"
            className="text-[14px] font-semibold text-primary hover:underline"
          >
            Return to Community home
          </Link>
        </div>
      </Card>
    </div>
  );
}
