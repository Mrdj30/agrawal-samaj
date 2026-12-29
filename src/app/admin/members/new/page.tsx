"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import {
  Eyebrow,
  Card,
  Input,
  MobileInput,
  Select,
  Button,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { FAMILIES } from "@/data/dummy";

export default function AddMemberPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [family, setFamily] = React.useState("");
  const [relationship, setRelationship] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [status, setStatus] = React.useState("pending");
  const [saved, setSaved] = React.useState(false);

  return (
    <AdminShell>
      <div className="space-y-6 max-w-[680px]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Members / New record</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Add member
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Create a member record and link it to an approved family.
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
          <Card className="p-8 space-y-4">
            <div className="flex items-center gap-2 text-success font-semibold text-[16px]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              Member record created
            </div>
            <p className="text-[14px] text-muted">
              {fullName} has been linked to {family || "the selected family"}{" "}
              with status <strong className="capitalize">{status}</strong>.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/admin/members">
                <Button>Back to members</Button>
              </Link>
              <Button variant="secondary" onClick={() => setSaved(false)}>
                Add another
              </Button>
            </div>
          </Card>
        ) : (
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
                placeholder="Enter full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Email address (Gmail for OTP login)"
                type="email"
                placeholder="member@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Select
                label="Family record"
                placeholder="Select family record"
                value={family}
                onChange={(e) => setFamily(e.target.value)}
                options={FAMILIES.map((f) => ({
                  label: `${f.familyName} · ${f.familyCode}`,
                  value: `${f.familyName} · ${f.familyCode}`,
                }))}
                required
              />
              <Select
                label="Relationship"
                placeholder="Select relationship"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                options={[
                  { label: "Head", value: "Head" },
                  { label: "Spouse", value: "Spouse" },
                  { label: "Daughter", value: "Daughter" },
                  { label: "Son", value: "Son" },
                  { label: "Adult family member", value: "Adult family member" },
                ]}
                required
              />
              <MobileInput
                label="Mobile number · Private"
                placeholder="Enter mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Select
                label="Approval status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={[
                  { label: "Pending review", value: "pending" },
                  { label: "Approved", value: "approved" },
                ]}
              />
              <div className="pt-2">
                <Button type="submit">Create member record</Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
