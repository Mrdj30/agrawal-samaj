"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import {
  Eyebrow,
  Card,
  ToggleSwitch,
  Input,
  Textarea,
  Button,
} from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";

export default function AutomaticWishesPage() {
  const [birthdayOn, setBirthdayOn] = React.useState(true);
  const [anniversaryOn, setAnniversaryOn] = React.useState(true);
  const [schedule, setSchedule] = React.useState("09:00 AM IST");
  const [eligibility, setEligibility] = React.useState(
    "Active members who opted into WhatsApp"
  );
  const [birthdayTemplate, setBirthdayTemplate] = React.useState(
    "Happy birthday, {{first_name}}! Warm wishes from Akola Agrawal Samaj."
  );
  const [anniversaryTemplate, setAnniversaryTemplate] = React.useState(
    "Happy anniversary, {{names}}! The Samaj wishes you both a wonderful year."
  );
  const [saved, setSaved] = React.useState(false);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <Eyebrow>WhatsApp automation</Eyebrow>
          <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
            Automatic wishes
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Manage birthday and anniversary schedules, opt-ins and message
            templates.
          </p>
        </div>

        {saved ? (
          <div className="rounded-2xl border border-[#CEE4D9] bg-success-tint px-5 py-3.5 text-[14px] flex items-center gap-2 text-success font-semibold">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Automation settings and templates saved.
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <Card className="p-6 sm:p-7 space-y-5">
            <h2 className="text-[18px] font-bold text-ink">
              Automation settings
            </h2>
            <div className="space-y-4">
              <ToggleSwitch
                checked={birthdayOn}
                onChange={setBirthdayOn}
                label="Birthday wishes"
                description="Send on the member's birthday"
              />
              <ToggleSwitch
                checked={anniversaryOn}
                onChange={setAnniversaryOn}
                label="Anniversary wishes"
                description="Send on the family anniversary"
              />
            </div>

            <div className="space-y-4 pt-2 border-t border-border">
              <Input
                label="Default schedule"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
              />
              <Input
                label="Recipient eligibility"
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
              />
            </div>
          </Card>

          <Card className="p-6 sm:p-7 space-y-5">
            <h2 className="text-[18px] font-bold text-ink">
              Message templates
            </h2>
            <Textarea
              label="Birthday template"
              rows={3}
              value={birthdayTemplate}
              onChange={(e) => setBirthdayTemplate(e.target.value)}
            />
            <Textarea
              label="Anniversary template"
              rows={3}
              value={anniversaryTemplate}
              onChange={(e) => setAnniversaryTemplate(e.target.value)}
            />
            <p className="text-[14px] text-muted">
              Available variables:{" "}
              <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">
                {"{{first_name}}"}
              </code>
              ,{" "}
              <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">
                {"{{names}}"}
              </code>
              ,{" "}
              <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">
                {"{{date}}"}
              </code>
            </p>
          </Card>
        </div>

        <div>
          <Button onClick={() => setSaved(true)}>Save settings</Button>
        </div>
      </div>
    </AdminShell>
  );
}
