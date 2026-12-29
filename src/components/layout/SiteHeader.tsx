"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/components/auth/AuthContext";

export interface NavItem {
  label: string;
  href: string;
}

const LOGGED_OUT_NAV: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Contact", href: "/contact" },
  { label: "Sign in", href: "/auth" },
];

const MEMBER_NAV: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Directory", href: "/directory" },
  { label: "Business", href: "/business" },
  { label: "Matrimonial", href: "/matrimonial" },
  { label: "Blood SOS", href: "/blood-sos" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
  { label: "Profile", href: "/profile" },
];

interface SiteHeaderProps {
  navItems?: NavItem[];
  badgeLabel?: string;
  minimal?: boolean;
}

export function SiteHeader({
  navItems,
  badgeLabel = "MEMBERS ONLY",
  minimal = false,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isApproved = user?.status === "approved";
  const isAdmin = isApproved && user?.role === "admin";

  const computedNav: NavItem[] = navItems
    ? navItems
    : isApproved
    ? isAdmin
      ? [...MEMBER_NAV, { label: "Admin", href: "/admin" }]
      : MEMBER_NAV
    : LOGGED_OUT_NAV;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo href="/" />
        </div>

        {!minimal ? (
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {computedNav.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  className={cn(
                    "rounded-lg px-3 py-2 text-[14px] font-medium transition-colors whitespace-nowrap",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                    isActive
                      ? "bg-tint text-primary font-semibold"
                      : "text-ink/80 hover:text-primary hover:bg-tint/60"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="flex items-center gap-3">
          <Badge variant="primary" uppercase className="hidden sm:inline-flex">
            {badgeLabel}
          </Badge>

          {!minimal ? (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-tint lg:hidden cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile navigation panel */}
      {!minimal && mobileOpen ? (
        <div className="border-t border-border bg-surface px-4 py-3 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {computedNav.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-[48px] items-center justify-between rounded-xl px-4 py-3 text-[15px] font-medium transition-colors",
                    isActive
                      ? "bg-tint text-primary font-semibold"
                      : "text-ink hover:bg-canvas"
                  )}
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="text-muted">
                    ›
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
