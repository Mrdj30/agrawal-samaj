"use client";

import * as React from "react";
import { CheckCircle2, Clock, Users, XCircle } from "lucide-react";
import {
  Eyebrow,
  Card,
  Select,
  Textarea,
  Button,
  Badge,
  NoticeBanner,
  TableContainer,
  DataTable,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";
import { HoldToConfirmButton, SuccessTick } from "@/components/ui/MicroInteractions";

const DELIVERY_ROWS = [
  { recipient: "Recipient 01024", updated: "11:30 AM", status: "Delivered" },
  { recipient: "Recipient 01027", updated: "11:30 AM", status: "Delivered" },
  { recipient: "Recipient 01031", updated: "11:31 AM", status: "Queued" },
  { recipient: "Recipient 01033", updated: "11:31 AM", status: "Failed" },
];

export default function BulkWhatsAppPage() {
  const [step, setStep] = React.useState<"compose" | "preview" | "delivery">(
    "compose"
  );
  const [msgType, setMsgType] = React.useState<"Event" | "Shok Sandesh">(
    "Event"
  );
  const [filter, setFilter] = React.useState("Opted-in members · Akola");
  const [template, setTemplate] = React.useState("Samaj event announcement");
  const [message, setMessage] = React.useState(
    "Namaste! Join us for New Year Samaj Milan on Sunday, 10 January at 10:00 AM at Samaj Bhavan, Akola. We look forward to seeing you. — Akola Agrawal Samaj"
  );
  const [confirmed, setConfirmed] = React.useState(false);

  return (
    <AdminShell>
      <div className="space-y-6 max-w-[880px]">
        <div>
          <Eyebrow>
            {step === "compose"
              ? "Communications / Compose"
              : step === "preview"
              ? "Communications / Preview"
              : "Communications / Delivery"}
          </Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            {step === "compose"
              ? "Bulk WhatsApp"
              : step === "preview"
              ? "Message preview"
              : "Delivery status"}
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            {step === "compose"
              ? "Send an event notice or Shok Sandesh to an opted-in audience."
              : step === "preview"
              ? "Review the exact message and audience before sending."
              : "Campaign WA-024 · New Year Samaj Milan · 28 Dec 2026, 11:30 AM"}
          </p>
        </div>

        {step === "compose" ? (
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="space-y-2">
              <span className="text-[14px] font-semibold text-ink">
                Message type
              </span>
              <div className="flex items-center gap-6 text-[14px]">
                {(["Event", "Shok Sandesh"] as const).map((t) => (
                  <label
                    key={t}
                    className="inline-flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="msgType"
                      checked={msgType === t}
                      onChange={() => setMsgType(t)}
                      className="h-4 w-4 accent-primary"
                    />
                    <span className="font-medium text-ink">{t}</span>
                  </label>
                ))}
              </div>
            </div>

            <Select
              label="Recipient filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              options={[
                {
                  label: "Opted-in members · Akola",
                  value: "Opted-in members · Akola",
                },
                {
                  label: "All opted-in families",
                  value: "All opted-in families",
                },
                {
                  label: "Committee members",
                  value: "Committee members",
                },
              ]}
            />

            <Select
              label="Template"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              options={[
                {
                  label: "Samaj event announcement",
                  value: "Samaj event announcement",
                },
                { label: "Shok Sandesh notice", value: "Shok Sandesh notice" },
              ]}
            />

            <Textarea
              label="Message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            <NoticeBanner
              title="248 eligible recipients"
              description="Only opted-in members matching the audience filter will receive this message."
              icon={<Users className="h-3.5 w-3.5" />}
            />

            <Button onClick={() => setStep("preview")}>Preview message</Button>
          </Card>
        ) : step === "preview" ? (
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="space-y-1">
              <Eyebrow className="text-muted">
                {msgType} · 248 recipients
              </Eyebrow>
              <p className="text-[14px] font-semibold text-ink">{filter}</p>
            </div>

            <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint p-5 space-y-2">
              <p className="text-[14px] font-semibold text-success">
                Akola Agrawal Samaj
              </p>
              <p className="text-[14px] text-ink leading-relaxed">{message}</p>
              <p className="text-[14px] text-muted">Preview · 11:30 AM</p>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[#EBD5DC] bg-tint p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span className="text-[14px] text-ink leading-relaxed">
                <strong className="font-semibold text-primary">
                  Confirm before sending:
                </strong>{" "}
                I have reviewed the message and audience. The campaign will
                appear in delivery status after it is sent.
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <HoldToConfirmButton
                disabled={!confirmed}
                label="Send to 248 recipients (Test mode)"
                onConfirm={async () => {
                  try {
                    await fetch("/api/whatsapp/simulate", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        type: msgType,
                        audience: filter,
                        message,
                      }),
                    });
                  } catch {
                    // Simulated fallback in local demo mode
                  }
                  setStep("delivery");
                }}
              />
              <Button variant="ghost" onClick={() => setStep("compose")}>
                Back to edit message
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-4 flex items-center gap-3">
              <SuccessTick size={36} />
              <div>
                <p className="text-[14px] font-semibold text-success">
                  Campaign simulated (WhatsApp test mode — nothing sent)
                </p>
                <p className="text-[14px] text-ink/85">
                  238 delivered · 8 queued · 2 failed out of 248 recipients.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <Card className="p-6 space-y-2">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <p className="text-[30px] font-bold text-ink leading-none">
                  238
                </p>
                <p className="text-[14px] text-muted">Delivered</p>
              </Card>
              <Card className="p-6 space-y-2">
                <Clock className="h-5 w-5 text-[#9B611F]" />
                <p className="text-[30px] font-bold text-ink leading-none">8</p>
                <p className="text-[14px] text-muted">Queued</p>
              </Card>
              <Card className="p-6 space-y-2">
                <XCircle className="h-5 w-5 text-danger" />
                <p className="text-[30px] font-bold text-ink leading-none">2</p>
                <p className="text-[14px] text-muted">Failed</p>
              </Card>
            </div>

            {/* Stacked list for phones (< md) */}
            <div className="md:hidden divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {DELIVERY_ROWS.map((row) => (
                <div
                  key={row.recipient}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-ink">
                      {row.recipient}
                    </p>
                    <p className="text-[14px] text-muted">{row.updated}</p>
                  </div>
                  <Badge
                    variant={
                      row.status === "Delivered"
                        ? "success"
                        : row.status === "Queued"
                        ? "saffron"
                        : "danger"
                    }
                  >
                    {row.status}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <TableContainer>
                <DataTable>
                  <TableHead>
                    <tr>
                      <TableHeaderCell>Recipient</TableHeaderCell>
                      <TableHeaderCell>Updated</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Delivery status
                      </TableHeaderCell>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {DELIVERY_ROWS.map((row) => (
                      <TableRow key={row.recipient}>
                        <TableCell className="font-semibold text-ink">
                          {row.recipient}
                        </TableCell>
                        <TableCell className="text-muted">
                          {row.updated}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant={
                              row.status === "Delivered"
                                ? "success"
                                : row.status === "Queued"
                                ? "saffron"
                                : "danger"
                            }
                          >
                            {row.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </DataTable>
              </TableContainer>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={() => setStep("compose")}>
                Compose new message
              </Button>
              <Button variant="outline">Refresh delivery status</Button>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
