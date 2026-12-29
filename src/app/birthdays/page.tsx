"use client";

import * as React from "react";
import { Eyebrow, Card, Badge } from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { ANNIVERSARIES_LIST, BIRTHDAYS_LIST } from "@/data/dummy";

function statusVariant(status: "Sent" | "Scheduled" | "Not sent") {
  if (status === "Sent") return "success";
  if (status === "Scheduled") return "saffron";
  return "neutral";
}

export default function BirthdaysPage() {
  return (
    <MemberShell>
      <div className="space-y-6">
        <div>
          <Eyebrow>Celebrations</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Birthdays & anniversaries
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Today, 28 December 2026 · Automated WhatsApp wish status
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="overflow-hidden">
            <div className="border-b border-border px-6 py-4">
              <h2 className="text-[16px] font-bold text-ink">Birthdays</h2>
            </div>
            <div className="divide-y divide-border">
              {BIRTHDAYS_LIST.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="text-[14px] text-muted">{item.date}</p>
                  </div>
                  <Badge variant={statusVariant(item.whatsappStatus)}>
                    {item.whatsappStatus}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-border px-6 py-4">
              <h2 className="text-[16px] font-bold text-ink">Anniversaries</h2>
            </div>
            <div className="divide-y divide-border">
              {ANNIVERSARIES_LIST.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="text-[14px] text-muted">{item.date}</p>
                  </div>
                  <Badge variant={statusVariant(item.whatsappStatus)}>
                    {item.whatsappStatus}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </MemberShell>
  );
}
