"use client";

import * as React from "react";
import {
  ArrowRight,
  Calendar,
  Clock,
  Droplets,
  Home,
  LayoutGrid,
  Lock,
  MessageSquare,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import {
  SiteHeader,
  SiteFooter,
  Sidebar,
  Button,
  Badge,
  Input,
  MobileInput,
  SearchInput,
  Select,
  Textarea,
  OtpInput,
  ToggleSwitch,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  KpiCard,
  NoticeBanner,
  Eyebrow,
  TableContainer,
  DataTable,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TablePagination,
  EmptyState,
  LoadingState,
  CardSkeleton,
  type SidebarItem,
} from "@/components";
import {
  ADMIN_MEMBERS_TABLE,
  BUSINESS_LISTINGS,
  FAMILIES,
  GOTRA_OPTIONS,
  SITE_META,
} from "@/data/dummy";

const COLOR_TOKENS = [
  { name: "Canvas", hex: "#F9F8F4", swatchClass: "bg-canvas border border-border" },
  { name: "Surface", hex: "#FFFFFF", swatchClass: "bg-surface border border-border" },
  { name: "Primary", hex: "#661D33", swatchClass: "bg-primary" },
  { name: "Dark Maroon", hex: "#471123", swatchClass: "bg-dark-maroon" },
  { name: "Ink", hex: "#261B1F", swatchClass: "bg-ink" },
  { name: "Muted", hex: "#62565B", swatchClass: "bg-muted" },
  { name: "Border", hex: "#E8DFDD", swatchClass: "bg-border" },
  { name: "Tint", hex: "#F6EBEE", swatchClass: "bg-tint border border-[#EBD5DC]" },
  { name: "Saffron", hex: "#D08937", swatchClass: "bg-saffron" },
  { name: "Success", hex: "#236447", swatchClass: "bg-success" },
];

const PREVIEW_SIDEBAR_ITEMS: SidebarItem[] = [
  { label: "Overview", href: "/components", icon: <LayoutGrid className="h-4 w-4" /> },
  { label: "Family directory", href: "/directory", icon: <Users className="h-4 w-4" /> },
  { label: "Admin panel", href: "/admin", icon: <ShieldCheck className="h-4 w-4" /> },
  { label: "Blood SOS", href: "#badges", icon: <Droplets className="h-4 w-4" /> },
  { label: "Bulk WhatsApp", href: "#tables", icon: <MessageSquare className="h-4 w-4" /> },
  { label: "Profile", href: "/auth", icon: <User className="h-4 w-4" /> },
  { label: "Community home", href: "/", icon: <Home className="h-4 w-4" /> },
];

export default function ComponentsPreviewPage() {
  const [otp, setOtp] = React.useState("4829");
  const [birthdayAuto, setBirthdayAuto] = React.useState(true);
  const [anniversaryAuto, setAnniversaryAuto] = React.useState(false);
  const [page, setPage] = React.useState(1);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader badgeLabel="UI FOUNDATIONS" />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
        {/* Hero Header matching 05 · Design system.png */}
        <section className="rounded-2xl bg-dark-maroon px-8 py-10 text-white shadow-xs">
          <p className="text-[14px] font-semibold uppercase tracking-normal text-white/75">
            05 / UI Foundations
          </p>
          <h1 className="mt-2 text-[32px] sm:text-[40px] font-bold tracking-[-0.01em] leading-tight">
            Akola Agrawal Samaj
          </h1>
          <p className="mt-2 text-[15px] text-white/85">
            Private community website & admin panel design system · 8px grid ·
            16px card radius · 48px primary buttons · Inter.
          </p>
        </section>

        {/* Semantic Color Palette */}
        <section id="colors" className="space-y-4 scroll-mt-24">
          <h2 className="text-[22px] font-bold tracking-[-0.01em] text-ink">
            Semantic color
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {COLOR_TOKENS.map((token) => (
              <div
                key={token.name}
                className="rounded-2xl border border-border bg-surface p-3 flex flex-col gap-3"
              >
                <div className={`h-16 w-full rounded-xl ${token.swatchClass}`} />
                <div>
                  <p className="text-[14px] font-semibold text-ink">
                    {token.name}
                  </p>
                  <p className="text-[14px] font-mono text-muted">
                    {token.hex}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography & Core Controls (2-col matching 05 · Design system.png) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-7 flex flex-col gap-4">
            <Eyebrow className="text-ink">Typography / Inter</Eyebrow>
            <div className="space-y-3">
              <p className="text-[36px] font-bold tracking-[-0.01em] leading-tight text-ink">
                Rooted in Akola
              </p>
              <p className="text-[28px] font-bold tracking-[-0.01em] leading-snug text-ink">
                Family directory
              </p>
              <p className="text-[20px] font-bold text-ink">Upcoming events</p>
              <p className="text-[15px] text-muted leading-relaxed">
                Clear, readable messages for every generation.
              </p>
              <p className="text-[14px] font-semibold uppercase tracking-normal text-ink">
                Registration details
              </p>
            </div>
          </Card>

          <Card className="p-7 flex flex-col gap-5" id="badges">
            <Eyebrow className="text-ink">Controls & states</Eyebrow>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary action</Button>
              <Button variant="secondary">Secondary action</Button>
              <Button variant="primary" disabled>
                Disabled action
              </Button>
            </div>
            <MobileInput placeholder="Enter mobile number" />
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Verified</Badge>
              <Badge variant="saffron">Pending</Badge>
              <Badge variant="primary">Loading</Badge>
              <Badge variant="danger">Failed</Badge>
              <Badge variant="success" dot>
                Delivered
              </Badge>
              <Badge variant="primary" uppercase>
                Members only
              </Badge>
            </div>
            <p className="text-[14px] text-muted pt-1">
              8 px grid · 16 px card radius · 48 px primary buttons · visible
              focus rings
            </p>
          </Card>
        </section>

        {/* Full Buttons Matrix */}
        <section id="buttons" className="space-y-4 scroll-mt-24">
          <div>
            <Eyebrow>Components</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] text-ink">
              Buttons
            </h2>
          </div>
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Explore directory
              </Button>
              <Button variant="secondary">Review request</Button>
              <Button variant="outline">Excel import</Button>
              <Button variant="ghost">Cancel</Button>
              <Button variant="danger">Reject</Button>
              <Button variant="primary" isLoading>
                Verifying...
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <Button size="sm" variant="primary">
                Small (36px)
              </Button>
              <Button size="md" variant="primary">
                Default Primary (48px)
              </Button>
              <Button size="lg" variant="secondary">
                Large Secondary (48px)
              </Button>
            </div>
          </Card>
        </section>

        {/* Inputs & Form Controls */}
        <section id="inputs" className="space-y-4 scroll-mt-24">
          <div>
            <Eyebrow>Forms</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] text-ink">
              Inputs & controls
            </h2>
          </div>
          <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Full name"
                placeholder="e.g. Kavita Goyal"
                hint="As recorded in the Samaj family register."
              />
              <MobileInput
                label="Registered mobile number"
                placeholder="Enter mobile number"
                hint="Private numbers are never displayed in member lists."
              />
              <Select
                label="Gotra"
                placeholder="Select gotra"
                defaultValue=""
                options={GOTRA_OPTIONS.map((g) => ({ label: g, value: g }))}
              />
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] font-semibold text-ink">
                  Search directory
                </span>
                <SearchInput placeholder="Search family or head name" />
              </div>
              <Textarea
                label="Enquiry message"
                placeholder="How can we help?"
                rows={3}
              />
              <div className="space-y-5">
                <OtpInput value={otp} onChange={setOtp} />
                <div className="rounded-xl border border-border bg-canvas/60 p-4 space-y-3">
                  <ToggleSwitch
                    checked={birthdayAuto}
                    onChange={setBirthdayAuto}
                    label="Birthday wishes"
                    description="Send automatically on the member's birthday"
                  />
                  <ToggleSwitch
                    checked={anniversaryAuto}
                    onChange={setAnniversaryAuto}
                    label="Anniversary wishes"
                    description="Send on the family anniversary"
                  />
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* Cards, KPI Stats & Privacy Notice */}
        <section id="cards" className="space-y-4 scroll-mt-24">
          <div>
            <Eyebrow>Surfaces</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] text-ink">
              Cards & callouts
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <KpiCard
              label="Total families"
              value={SITE_META.totalFamilies}
              icon={<Users className="h-5 w-5" />}
            />
            <KpiCard
              label="Pending approvals"
              value={SITE_META.pendingApprovalsCount}
              highlight="saffron"
              icon={<Clock className="h-5 w-5 text-[#9B611F]" />}
            />
            <KpiCard
              label="Today's birthdays"
              value={SITE_META.todaysBirthdaysCount}
              highlight="tint"
              icon={<Calendar className="h-5 w-5" />}
            />
          </div>

          <NoticeBanner
            title="Member privacy"
            description="Access principle: never show private personal numbers in member lists. Show only designated family-head and business contacts."
            icon={<Lock className="h-3.5 w-3.5" />}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BUSINESS_LISTINGS.map((biz) => (
              <Card key={biz.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle>{biz.name}</CardTitle>
                    <Badge variant="success">Verified</Badge>
                  </div>
                  <CardDescription>
                    {biz.category} · {biz.city}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-[14px] text-ink/80">{biz.description}</p>
                  <p className="text-[14px] font-medium text-muted">
                    {biz.hours} · {biz.businessPhone}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Tables */}
        <section id="tables" className="space-y-4 scroll-mt-24">
          <div>
            <Eyebrow>Data display</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] text-ink">
              Tables
            </h2>
          </div>

          <TableContainer>
            <DataTable>
              <TableHead>
                <tr>
                  <TableHeaderCell>Member</TableHeaderCell>
                  <TableHeaderCell>Member ID</TableHeaderCell>
                  <TableHeaderCell>Family</TableHeaderCell>
                  <TableHeaderCell>Gotra</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Action
                  </TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {ADMIN_MEMBERS_TABLE.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-semibold text-ink">
                      {member.fullName}
                    </TableCell>
                    <TableCell className="font-mono text-[14px] text-muted">
                      {member.memberCode}
                    </TableCell>
                    <TableCell className="text-muted">
                      {member.familyName}
                    </TableCell>
                    <TableCell className="text-muted">{member.gotra}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          member.status === "approved" ? "success" : "saffron"
                        }
                      >
                        {member.status === "approved" ? "Approved" : "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="font-semibold text-primary hover:underline cursor-pointer">
                        {member.status === "approved" ? "Edit" : "Review"}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </DataTable>
          </TableContainer>
          <TablePagination
            summary={`Showing 1–${ADMIN_MEMBERS_TABLE.length} of ${FAMILIES.length},000`}
            currentPage={page}
            totalPages={3}
            onPageChange={setPage}
          />
        </section>

        {/* Sidebar Navigation Preview */}
        <section id="shell" className="space-y-4 scroll-mt-24">
          <div>
            <Eyebrow>Navigation shell</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] text-ink">
              Sidebar & workspace layout
            </h2>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-canvas flex flex-col md:flex-row">
            <Sidebar
              eyebrow="Administration"
              items={PREVIEW_SIDEBAR_ITEMS}
              className="w-full md:w-[248px] border-b md:border-b-0 md:border-r border-border"
            />
            <div className="flex-1 p-6 sm:p-8 space-y-3">
              <Eyebrow>Workspace content area</Eyebrow>
              <h3 className="text-[20px] font-bold text-ink">
                Header, Sidebar & Footer
              </h3>
              <p className="text-[14px] text-muted max-w-xl leading-relaxed">
                The public header and footer frame community pages, while{" "}
                <code className="rounded bg-tint px-1.5 py-0.5 text-[14px] text-primary">
                  WorkspaceShell
                </code>{" "}
                provides a responsive sidebar drawer for both the Member
                Workspace and Admin Panel.
              </p>
            </div>
          </div>
        </section>

        {/* Empty & Loading States */}
        <section id="states" className="space-y-4 scroll-mt-24">
          <div>
            <Eyebrow>Feedback states</Eyebrow>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] text-ink">
              Empty & loading states
            </h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <EmptyState
              title="No families found"
              description="Try clearing the filters or searching for a different family name."
              actionLabel="Clear filters"
            />
            <div className="space-y-4">
              <LoadingState label="Loading families..." rows={4} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
