"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  Input,
  Textarea,
  Button,
} from "@/components";
import { DirectionsButton } from "@/components/ui/ActionButtons";
import { COMMITTEE_MEMBERS, SITE_META } from "@/data/dummy";
import { BottomNav } from "@/components/layout/BottomNav";

const ENQUIRY_TYPES = [
  "General enquiry",
  "Membership request help",
  "Event / hall booking",
  "Blood SOS / urgent support",
  "Business listing update",
];

const FAQS = [
  {
    q: "How do I get approved for the member portal?",
    a: "Submit the Request membership form with your email OTP. After committee approval, sign in with your email and create your 4-digit PIN.",
  },
  {
    q: "Who can see my family phone numbers?",
    a: "Only designated family-head and business numbers are shown to approved members. Private member phone numbers stay hidden.",
  },
  {
    q: "How do I update my family details?",
    a: "Open My Family after signing in to add or edit members in your own family record.",
  },
];

export default function ContactPage() {
  const [name, setName] = React.useState("");
  const [contact, setContact] = React.useState("");
  const [enquiryType, setEnquiryType] = React.useState(ENQUIRY_TYPES[0]);
  const [message, setMessage] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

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

            <dl className="space-y-3 text-[14px]">
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="font-semibold text-ink">Office hours (sample)</dt>
                  <dd className="text-muted">Mon–Sat · 10:00 AM – 6:00 PM</dd>
                </div>
              </div>
              <div>
                <dt className="font-semibold text-ink">Phone (sample)</dt>
                <dd className="mt-0.5 text-muted">{SITE_META.officePhone}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Email (sample)</dt>
                <dd className="mt-0.5 text-muted">{SITE_META.officeEmail}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Address</dt>
                <dd className="mt-0.5 text-muted leading-relaxed">
                  {SITE_META.address}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${SITE_META.officePhone.replace(/\s+/g, "")}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-[13px] font-semibold text-white hover:bg-dark-maroon transition-colors"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call
              </a>
              <a
                href={`https://wa.me/${SITE_META.officePhone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-tint transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={`mailto:${SITE_META.officeEmail}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-tint transition-colors"
              >
                <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
                Email
              </a>
              <DirectionsButton destination={SITE_META.address} label="Get directions" />
            </div>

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
                <div className="space-y-1.5">
                  <label
                    htmlFor="enquiry-type"
                    className="block text-[14px] font-medium text-ink"
                  >
                    Enquiry type
                  </label>
                  <select
                    id="enquiry-type"
                    value={enquiryType}
                    onChange={(e) => setEnquiryType(e.target.value)}
                    className="h-12 w-full rounded-[10px] border border-border bg-surface px-4 text-[15px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    {ENQUIRY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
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

        {/* Committee contacts (sample) & FAQ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-[18px] font-bold text-ink">
                Committee contacts
              </h2>
              <p className="text-[13px] text-muted">Sample demo details</p>
            </div>
            <ul className="divide-y divide-border text-[14px]">
              {COMMITTEE_MEMBERS.map((cm) => (
                <li
                  key={cm.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-ink">{cm.name}</p>
                    <p className="text-[13px] text-muted">{cm.role}</p>
                  </div>
                  <a
                    href={`tel:${SITE_META.officePhone.replace(/\s+/g, "")}`}
                    className="text-[13px] font-semibold text-primary hover:underline"
                  >
                    Office desk
                  </a>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-[18px] font-bold text-ink">FAQ</h2>
            <div className="divide-y divide-border">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 text-left text-[14px] font-semibold text-ink cursor-pointer"
                    >
                      <span>{item.q}</span>
                      {open ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-primary" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                      )}
                    </button>
                    {open ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        {item.a}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </main>

      <SiteFooter className="pb-24 lg:pb-5" />
      <BottomNav mode="member" />
    </div>
  );
}
