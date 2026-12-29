"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Eyebrow, Card, Input, Select, Button } from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { ADMIN_MEMBERS_TABLE } from "@/data/dummy";

export default function EditMemberPage() {
  const params = useParams<{ id: string }>();
  const member =
    ADMIN_MEMBERS_TABLE.find((m) => m.memberCode === params?.id) ??
    ADMIN_MEMBERS_TABLE[0];

  const [fullName, setFullName] = React.useState(member.fullName);
  const [email, setEmail] = React.useState(member.email ?? "");
  const [familyRecord, setFamilyRecord] = React.useState(
    `${member.familyName} · F-1008`
  );
  const [relationship, setRelationship] = React.useState<string>(
    member.relationship
  );
  const [privatePhone, setPrivatePhone] = React.useState("+91 00000 01024");
  const [status, setStatus] = React.useState<string>(member.status);
  const [saved, setSaved] = React.useState(false);

  return (
    <AdminShell>
      <div className="space-y-6 max-w-[680px]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Members / Edit record</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
              Edit member
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              {member.fullName} · Member {member.memberCode} ·{" "}
              {member.familyName}
            </p>
          </div>
          <Link
            href="/admin/members"
            className="text-[14px] font-semibold text-primary hover:underline"
          >
            ← Back
          </Link>
        </div>

        {saved ? (
          <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-3.5 text-[14px] flex items-center gap-2 text-success font-semibold">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Member changes saved.
          </div>
        ) : null}

        <Card className="p-6 sm:p-7">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSaved(true);
            }}
          >
            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email address (Gmail for OTP login)"
              type="email"
              placeholder="member@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Family record"
              value={familyRecord}
              onChange={(e) => setFamilyRecord(e.target.value)}
            />
            <Input
              label="Relationship"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
            />
            <Input
              label="Mobile number · Private"
              value={privatePhone}
              onChange={(e) => setPrivatePhone(e.target.value)}
            />
            <Select
              label="Approval status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { label: "Approved", value: "approved" },
                { label: "Pending review", value: "pending" },
                { label: "Rejected", value: "rejected" },
              ]}
            />
            <div className="pt-2">
              <Button type="submit">Save member changes</Button>
            </div>
          </form>
        </Card>
      </div>
    </AdminShell>
  );
}
