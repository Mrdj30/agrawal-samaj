"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  Droplets,
  Home,
  LayoutGrid,
  MessageSquare,
  User,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthContext";

interface BottomNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  matchPrefix?: string[];
}

const MEMBER_ITEMS: BottomNavItem[] = [
  { label: "Home", href: "/", icon: <Home className="h-5 w-5" /> },
  {
    label: "Directory",
    href: "/directory",
    icon: <Users className="h-5 w-5" />,
    matchPrefix: ["/directory"],
  },
  {
    label: "SOS",
    href: "/blood-sos",
    icon: <Droplets className="h-5 w-5" />,
    matchPrefix: ["/blood-sos"],
  },
  {
    label: "Services",
    href: "/services",
    icon: <LayoutGrid className="h-5 w-5" />,
    matchPrefix: ["/services", "/business", "/matrimonial", "/birthdays", "/gallery", "/contact"],
  },
  {
    label: "Profile",
    href: "/profile",
    icon: <User className="h-5 w-5" />,
    matchPrefix: ["/profile", "/my-family"],
  },
];

const ADMIN_ITEMS: BottomNavItem[] = [
  {
    label: "Overview",
    href: "/admin",
    icon: <LayoutGrid className="h-5 w-5" />,
  },
  {
    label: "Approvals",
    href: "/admin/approvals",
    icon: <CheckCircle2 className="h-5 w-5" />,
    matchPrefix: ["/admin/approvals"],
  },
  {
    label: "Bulk message",
    href: "/admin/whatsapp",
    icon: <MessageSquare className="h-5 w-5" />,
    matchPrefix: ["/admin/whatsapp", "/admin/wishes"],
  },
  {
    label: "Members",
    href: "/admin/members",
    icon: <Users className="h-5 w-5" />,
    matchPrefix: ["/admin/members", "/admin/import"],
  },
];

export function BottomNav({
  mode = "member",
}: {
  mode?: "member" | "admin";
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const items = mode === "admin" ? ADMIN_ITEMS : MEMBER_ITEMS;

  // Hide bottom navigation for logged-out or unapproved visitors
  if (!user || user.status !== "approved") {
    return null;
  }

  return (
    <nav
      aria-label={mode === "admin" ? "Admin mobile navigation" : "Mobile navigation"}
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90 md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className={cn(
          "mx-auto grid max-w-[600px] items-stretch",
          mode === "admin" ? "grid-cols-4" : "grid-cols-5"
        )}
      >
        {items.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : item.href === "/admin"
              ? pathname === "/admin"
              : item.matchPrefix
              ? item.matchPrefix.some((p) => pathname.startsWith(p))
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                isActive ? "text-primary font-semibold" : "text-muted hover:text-ink"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                  isActive ? "bg-tint text-primary" : "bg-transparent"
                )}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="truncate max-w-full leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
