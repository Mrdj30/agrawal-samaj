"use client";

import * as React from "react";
import { CheckCircle2, MapPin } from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  Input,
  Textarea,
  Button,
} from "@/components";
import { SITE_META } from "@/data/dummy";
import { BottomNav } from "@/components/layout/BottomNav";

export default function ContactPage() {
  const [name, setName] = React.useState("");
  const [contact, setContact] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader badgeLabel="MEMBERS ONLY" />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="space-y-1.5">
          <Eyebrow>We&apos;re here to help</Eyebrow>
          <h1 className="text-[34px] font-bold tracking-[-0.01em] text-ink">
            Contact us
          </h1>
          <p className="text-[15px] text-muted">
            Speak with the Samaj office or send an enquiry.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Samaj office card + illustrative map */}
          <Card className="p-6 sm:p-7 space-y-5">
            <h2 className="text-[20px] font-bold text-ink">Samaj office</h2>

            <dl className="space-y-4 text-[14px]">
              <div>
                <dt className="font-semibold text-ink">Phone</dt>
                <dd className="mt-0.5 text-muted">{SITE_META.officePhone}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Email</dt>
                <dd className="mt-0.5 text-muted">{SITE_META.officeEmail}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Address</dt>
                <dd className="mt-0.5 text-muted leading-relaxed">
                  {SITE_META.address}
                </dd>
              </div>
            </dl>

            {/* Illustrative vector map matching /design/01 Contact us */}
            <div className="overflow-hidden rounded-xl border border-border bg-[#F2EFEA]">
              <div className="relative h-44 w-full">
                <svg
                  viewBox="0 0 600 220"
                  className="h-full w-full"
                  aria-label="Illustrative map of Samaj Bhavan, Akola"
                  role="img"
                >
                  <rect width="600" height="220" fill="#F1ECE6" />
                  <rect x="20" y="20" width="120" height="75" rx="6" fill="#E3DDD6" />
                  <rect x="170" y="18" width="150" height="78" rx="6" fill="#DCE5D7" />
                  <rect x="350" y="18" width="110" height="78" rx="6" fill="#E3DDD6" />
                  <rect x="485" y="18" width="95" height="78" rx="6" fill="#E3DDD6" />
                  <rect x="20" y="128" width="180" height="72" rx="6" fill="#E3DDD6" />
                  <rect x="230" y="128" width="145" height="72" rx="6" fill="#E3DDD6" />
                  <rect x="405" y="128" width="175" height="72" rx="6" fill="#DCE5D7" />
                  <path
                    d="M0 112 H600 M155 0 V220 M335 0 V220 M472 0 V220"
                    stroke="#FFFFFF"
                    strokeWidth="14"
                  />
                  <path
                    d="M0 175 L600 55"
                    stroke="#FFFFFF"
                    strokeWidth="9"
                  />
                </svg>
                <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-md">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              <div className="border-t border-border bg-surface px-4 py-2.5 text-[14px] font-medium text-ink">
                Samaj Bhavan, Akola · Illustrative map
              </div>
            </div>
          </Card>

          {/* Send an enquiry form */}
          <Card className="p-6 sm:p-7 space-y-5">
            <h2 className="text-[20px] font-bold text-ink">Send an enquiry</h2>

            {submitted ? (
              <div className="rounded-xl border border-[#CEE4D9] bg-success-tint p-6 space-y-3">
                <div className="flex items-center gap-2 text-success font-semibold text-[15px]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Enquiry sent
                </div>
                <p className="text-[14px] text-ink/85 leading-relaxed">
                  Thank you, {name}. The Samaj office has received your message
                  and will reach out via {contact}.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSubmitted(false);
                    setName("");
                    setContact("");
                    setMessage("");
                  }}
                >
                  Send another enquiry
                </Button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <Input
                  label="Name"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Input
                  label="Email or mobile"
                  placeholder="How should we reach you?"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  required
                />
                <Textarea
                  label="Message"
                  placeholder="How can we help?"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
                <div className="pt-1">
                  <Button type="submit" size="md">
                    Send enquiry
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </main>

      <SiteFooter className="pb-24 lg:pb-5" />
      <BottomNav mode="member" />
    </div>
  );
}
