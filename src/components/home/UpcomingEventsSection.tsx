"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, Clock, Loader2, MapPin, X } from "lucide-react";
import type { CommunityEvent } from "@/types/community";
import { DirectionsButton } from "@/components/ui/ActionButtons";

const EVENT_DESCRIPTIONS: Record<string, string> = {
  "ev-1": "Join Samaj families across Akola to welcome the new year with blessings, cultural programmes and community lunch.",
  "ev-2": "Volunteer drive and community welfare activities organised by Samaj youth and trust members at Samaj Bhavan.",
  "ev-3": "An informal morning gathering for families to connect, share updates and enjoy refreshments together.",
  "ev-4": "Annual meeting of the trust committee and members covering hall development, accounts and upcoming programmes.",
  "ev-5": "Free preventive health screening camp with experienced local doctors for all age groups.",
  "ev-6": "Interactive mentoring session for students and young professionals on higher studies and career paths.",
  "ev-7": "An evening of music, performances and celebrations led by the Akola Agrawal Mahila Mandal.",
  "ev-8": "Community blood donation camp organised in collaboration with local Akola hospitals and blood banks.",
  "ev-9": "Felicitation and fellowship meet celebrating the contributions of our respected senior members.",
  "ev-10": "Festive Holi gathering with traditional colours, sweets and music for the whole family.",
};

function getEventDescription(ev: CommunityEvent): string {
  return (
    ev.description ||
    EVENT_DESCRIPTIONS[ev.id] ||
    "Community gathering organised by Akola Agrawal Samaj at Samaj Bhavan."
  );
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CALENDAR_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/** Computes weekday + full date directly from year/month/day (e.g., 8 Mar 2027 -> Mon, 8 Mar 2027). */
function formatEventDate(ev: CommunityEvent): string {
  const dateObj = new Date(ev.year, ev.monthIndex, ev.dayNumber);
  const weekday = SHORT_WEEKDAYS[dateObj.getDay()];
  return `${weekday}, ${ev.dayNumber} ${SHORT_MONTH_NAMES[ev.monthIndex]} ${ev.year}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Generates and downloads a valid .ics calendar file for the selected event. */
function downloadEventIcs(ev: CommunityEvent) {
  const startLocal = `${ev.year}${pad2(ev.monthIndex + 1)}${pad2(ev.dayNumber)}T${pad2(ev.startHour)}${pad2(ev.startMinute)}00`;
  const endDate = new Date(
    ev.year,
    ev.monthIndex,
    ev.dayNumber,
    ev.startHour,
    ev.startMinute + ev.durationMinutes
  );
  const endLocal = `${endDate.getFullYear()}${pad2(endDate.getMonth() + 1)}${pad2(endDate.getDate())}T${pad2(endDate.getHours())}${pad2(endDate.getMinutes())}00`;

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Akola Agrawal Samaj//Community Portal//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${ev.id}@akolasamaj.example`,
    `DTSTAMP:${startLocal}`,
    `DTSTART:${startLocal}`,
    `DTEND:${endLocal}`,
    `SUMMARY:${ev.title}`,
    `LOCATION:${ev.venue}, Akola, Maharashtra`,
    "DESCRIPTION:Akola Agrawal Samaj community event.",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${ev.id}-${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function UpcomingEventsSection({
  events,
  isApproved = false,
}: {
  events: CommunityEvent[];
  isApproved?: boolean;
}) {
  const [selectedId, setSelectedId] = React.useState(events[0]?.id ?? "");
  const [calYear, setCalYear] = React.useState(2027);
  const [calMonth, setCalMonth] = React.useState(0); // January 2027
  const [rsvps, setRsvps] = React.useState<Record<string, "going" | "not_going">>({});
  const [rsvpLoading, setRsvpLoading] = React.useState<"going" | "not_going" | null>(null);
  const [rsvpFeedback, setRsvpFeedback] = React.useState("");
  const [rsvpError, setRsvpError] = React.useState("");

  React.useEffect(() => {
    if (!isApproved) return;
    fetch("/api/events/rsvp", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; myRsvps?: Record<string, "going" | "not_going"> } | null) => {
        if (data?.ok && data.myRsvps) {
          setRsvps(data.myRsvps);
        }
      })
      .catch(() => {});
  }, [isApproved]);

  const submitRsvp = async (eventId: string, status: "going" | "not_going") => {
    setRsvpLoading(status);
    setRsvpFeedback("");
    setRsvpError("");
    try {
      const res = await fetch("/api/events/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, status }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setRsvpError(data.error ?? "Please sign in to save your RSVP.");
      } else {
        setRsvps((prev) => ({ ...prev, [eventId]: status }));
        setRsvpFeedback(
          data.message ??
            (status === "going"
              ? "RSVP saved: You are marked as Going."
              : "RSVP saved: You are marked as Not going.")
        );
      }
    } catch {
      setRsvpError("Could not save RSVP right now. Please try again.");
    } finally {
      setRsvpLoading(null);
    }
  };

  const featured = events.find((e) => e.id === selectedId) ?? events[0];
  const otherEvents = events.filter((e) => e.id !== featured?.id).slice(0, 3);

  const selectEvent = (ev: CommunityEvent) => {
    setSelectedId(ev.id);
    setCalYear(ev.year);
    setCalMonth(ev.monthIndex);
    setRsvpFeedback("");
    setRsvpError("");
  };

  const prevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  // Build calendar grid for calYear / calMonth
  const firstDayWeekday = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const eventMapForMonth = new Map<number, CommunityEvent>();
  events.forEach((ev) => {
    if (ev.year === calYear && ev.monthIndex === calMonth) {
      eventMapForMonth.set(ev.dayNumber, ev);
    }
  });

  const cells: Array<number | null> = [
    ...Array.from({ length: firstDayWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  if (!featured) return null;

  return (
    <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
      <div className="mb-6">
        <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink lg:sticky lg:top-24">
          Upcoming events
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Featured event card + compact January 2027 calendar */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Featured dark maroon event card */}
          <article className="rounded-2xl bg-dark-maroon text-white p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <span className="text-[40px] font-bold leading-none tracking-[-0.01em]">
                  {featured.day}
                </span>
                <span className="text-[14px] font-semibold uppercase text-white/80">
                  {SHORT_MONTH_NAMES[featured.monthIndex]} {featured.year}
                </span>
              </div>
              <span className="rounded-full bg-saffron px-3 py-1 text-[14px] font-semibold text-white leading-none">
                Featured
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-[22px] font-semibold leading-[1.2] text-white">
                {featured.title}
              </h3>
              <p className="text-[14px] leading-[1.55] text-white/90">
                {getEventDescription(featured)}
              </p>
              <p className="flex items-center gap-2 text-[14px] font-normal text-white/85">
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                {formatEventDate(featured)} · {featured.time}
              </p>
              <p className="flex items-center gap-2 text-[14px] font-normal text-white/85">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {featured.venue}
              </p>
            </div>

            <div className="pt-1 space-y-3">
              {/* RSVP Going / Not going (members) or Sign in to RSVP (guests) */}
              {isApproved ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={rsvpLoading !== null}
                    onClick={() => submitRsvp(featured.id, "going")}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      rsvps[featured.id] === "going"
                        ? "bg-success text-white"
                        : "border border-white/30 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {rsvpLoading === "going" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    )}
                    Going
                  </button>
                  <button
                    type="button"
                    disabled={rsvpLoading !== null}
                    onClick={() => submitRsvp(featured.id, "not_going")}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      rsvps[featured.id] === "not_going"
                        ? "bg-saffron text-white"
                        : "border border-white/30 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {rsvpLoading === "not_going" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4" aria-hidden="true" />
                    )}
                    Not going
                  </button>
                </div>
              ) : (
                <p className="text-[13px] text-white/80">
                  <Link
                    href="/auth"
                    className="font-semibold text-white underline underline-offset-4 decoration-white/50 hover:decoration-white"
                  >
                    Sign in
                  </Link>{" "}
                  to RSVP for this event.
                </p>
              )}
              {rsvpFeedback ? (
                <p className="text-[13px] font-medium text-white/95" role="status">
                  {rsvpFeedback}
                </p>
              ) : null}
              {rsvpError ? (
                <p className="text-[13px] font-medium text-saffron" role="alert">
                  {rsvpError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => downloadEventIcs(featured)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-surface px-4 text-[14px] font-semibold text-primary transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dark-maroon cursor-pointer"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  Add to calendar
                </button>
                <DirectionsButton
                  destination={`${featured.venue}, Akola, Maharashtra`}
                  variant="dark"
                  label="Get directions"
                />
              </div>
            </div>
          </article>

          {/* Compact month calendar */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[15px] font-semibold text-ink">
                {MONTH_NAMES[calMonth]} {calYear}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Previous month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-ink hover:bg-tint transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Next month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-ink hover:bg-tint transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {CALENDAR_HEADERS.map((h) => (
                <div
                  key={h}
                  className="py-1 text-[14px] font-semibold text-muted"
                >
                  {h}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {cells.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty-${idx}`} className="h-8" />;
                }
                const ev = eventMapForMonth.get(day);
                const isSelected = ev && ev.id === featured.id;

                if (ev) {
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => selectEvent(ev)}
                      title={ev.title}
                      className={`h-8 w-full rounded-lg text-[14px] font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-primary text-white"
                          : "bg-saffron text-white hover:bg-primary"
                      }`}
                    >
                      {day}
                    </button>
                  );
                }

                return (
                  <div
                    key={day}
                    className="flex h-8 items-center justify-center text-[14px] font-normal text-ink/75"
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Other 3 events as compact tear-off calendar rows (~88px) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {otherEvents.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => selectEvent(ev)}
              className="flex min-h-[88px] w-full items-center gap-4 sm:gap-5 rounded-2xl border border-border bg-surface p-4 text-left transition-colors hover:border-primary/40 hover:bg-tint/30 cursor-pointer"
            >
              {/* Tear-off calendar date block: maroon month strip on top, large date below */}
              <div className="flex w-[64px] shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-surface text-center">
                <span className="bg-primary py-1 text-[14px] font-semibold uppercase leading-none text-white">
                  {ev.month}
                </span>
                <span className="py-1.5 text-[22px] font-bold leading-none text-ink">
                  {ev.day}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-[18px] font-semibold leading-[1.2] text-ink truncate">
                  {ev.title}
                </h3>
                <p className="text-[14px] font-normal text-muted">
                  {formatEventDate(ev)} · {ev.time} · {ev.venue}
                </p>
                <p className="text-[13px] text-ink/75 line-clamp-2">
                  {getEventDescription(ev)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
