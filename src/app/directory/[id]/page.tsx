"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Eyebrow,
  NoticeBanner,
  TableContainer,
  DataTable,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { CallButton, WhatsAppButton } from "@/components/ui/ActionButtons";
import { FAMILIES } from "@/data/dummy";

export default function FamilyDetailPage() {
  const params = useParams<{ id: string }>();
  const family =
    FAMILIES.find((f) => f.id === params?.id) ?? FAMILIES[0];

  // Fallback synthetic member rows for families without explicit rows in dummy data
  const members =
    family.members.length > 0
      ? family.members
      : [
          {
            id: `${family.id}-head`,
            memberCode: "M-1101",
            familyId: family.id,
            familyName: family.familyName,
            fullName: family.headName,
            relationship: "Head" as const,
            gotra: family.gotra,
            dob: "12 May 1970",
            anniversary: "14 Feb",
            bloodGroup: family.bloodGroups[0] ?? "O+",
            publicContact: family.designatedContact,
            status: "approved" as const,
          },
        ];

  return (
    <MemberShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>
              <Link href="/directory" className="hover:underline">
                Directory
              </Link>{" "}
              / Family details
            </Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
              {family.familyName}
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Family ID {family.familyCode} · {family.gotra} gotra ·{" "}
              {family.city}
            </p>
          </div>
          <Link
            href="/directory"
            className="text-[14px] font-semibold text-primary hover:underline"
          >
            ← Back to directory
          </Link>
        </div>

        <NoticeBanner
          title="Designated family contact (visible to members)"
          description={`${family.headName} is the family head. Their designated contact number (${family.designatedContact}) is visible to approved Samaj members. All other members' personal numbers stay private.`}
        />

        {family.designatedContact ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <CallButton
              phone={family.designatedContact}
              label="Call family head"
            />
            <WhatsAppButton
              phone={family.designatedContact}
              message={`Namaskar ${family.headName}, I am reaching out via the Akola Agrawal Samaj directory.`}
              label="WhatsApp family head"
            />
          </div>
        ) : null}

        <div className="space-y-3">
          <h2 className="text-[18px] font-bold text-ink">Family members</h2>

          {/* Stacked list for phones (< md) */}
          <div className="md:hidden divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {members.map((member) => (
              <div key={member.id} className="p-6 space-y-1 text-[14px]">
                <p className="text-[15px] font-semibold text-ink">
                  {member.fullName}
                </p>
                <p className="text-muted">Relationship: {member.relationship}</p>
                <p className="text-muted">DOB: {member.dob}</p>
                <p className="text-muted">
                  Anniversary: {member.anniversary ?? "—"}
                </p>
                <p className="text-muted">Blood group: {member.bloodGroup}</p>
                <p className="text-muted">
                  Phone:{" "}
                  <span
                    className={
                      member.publicContact ? "font-medium text-ink" : ""
                    }
                  >
                    {member.publicContact ?? "Private"}
                  </span>
                </p>
              </div>
            ))}
          </div>

          {/* Data table for tablet & desktop (>= md) */}
          <div className="hidden md:block">
            <TableContainer>
              <DataTable>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Name</TableHeaderCell>
                    <TableHeaderCell>Relationship</TableHeaderCell>
                    <TableHeaderCell>DOB</TableHeaderCell>
                    <TableHeaderCell>Anniversary</TableHeaderCell>
                    <TableHeaderCell>Blood group</TableHeaderCell>
                    <TableHeaderCell>Phone</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-semibold text-ink">
                        {member.fullName}
                      </TableCell>
                      <TableCell className="text-muted">
                        {member.relationship}
                      </TableCell>
                      <TableCell className="text-muted">{member.dob}</TableCell>
                      <TableCell className="text-muted">
                        {member.anniversary ?? "—"}
                      </TableCell>
                      <TableCell className="font-medium">
                        {member.bloodGroup}
                      </TableCell>
                      <TableCell className="text-muted">
                        {member.publicContact ? (
                          <span className="font-medium text-ink">
                            {member.publicContact}
                          </span>
                        ) : (
                          "Private"
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </DataTable>
            </TableContainer>
          </div>
        </div>
      </div>
    </MemberShell>
  );
}
