"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Eyebrow, Card } from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";

const SERVICES = [
  {
    title: "Business directory",
    description: "Find verified local businesses",
    href: "/business",
  },
  {
    title: "Matrimonial",
    description: "Browse verified community profiles",
    href: "/matrimonial",
  },
  {
    title: "Birthdays & anniversaries",
    description: "See today's occasions and wish status",
    href: "/birthdays",
  },
  {
    title: "Gallery",
    description: "Browse community event albums",
    href: "/gallery",
  },
  {
    title: "Contact the Samaj",
    description: "Office details and enquiries",
    href: "/contact",
  },
];

export default function ServicesHubPage() {
  return (
    <MemberShell>
      <div className="space-y-6 max-w-[680px]">
        <div>
          <Eyebrow>App / Services</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Community services
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Find the Samaj services you use most.
          </p>
        </div>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-[16px] font-bold text-ink">Explore services</h2>
          </div>
          <div className="divide-y divide-border">
            {SERVICES.map((svc) => (
              <Link
                key={svc.href}
                href={svc.href}
                className="flex min-h-[64px] items-center justify-between gap-4 px-6 py-4 hover:bg-canvas transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink">
                    {svc.title}
                  </p>
                  <p className="text-[14px] text-muted">{svc.description}</p>
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </MemberShell>
  );
}
