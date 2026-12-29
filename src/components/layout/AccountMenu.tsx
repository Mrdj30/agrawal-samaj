"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthContext";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface MenuItemDef {
  id: string;
  label: string;
  href?: string;
  icon: React.ReactNode;
  danger?: boolean;
  dividerBefore?: boolean;
  onSelect: () => void;
}

export function AccountMenu({ fallbackName = "Member" }: { fallbackName?: string }) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [confirmLogout, setConfirmLogout] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const displayName = user?.name || fallbackName;
  const initials = getInitials(displayName);
  const isAdmin = user?.role === "admin";
  const adminEmail =
    (user as { email?: string } | null)?.email || "admin@example.com";
  const memberCode = user?.memberCode || "M-1024";
  const roleLabel = isAdmin ? "Admin" : "Member";

  const closeMenu = React.useCallback((returnFocus = false) => {
    setOpen(false);
    setConfirmLogout(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const handleConfirmLogout = React.useCallback(async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to clear client session even if network blips.
    }
    try {
      window.localStorage.removeItem("samaj_last_activity_at");
    } catch {
      // Ignore storage errors.
    }
    signOut();
    setOpen(false);
    setConfirmLogout(false);
    window.location.replace("/auth");
  }, [signOut]);

  const items: MenuItemDef[] = React.useMemo(() => {
    if (isAdmin) {
      // Strictly separated Admin account dropdown:
      // NO My Family, NO member My Profile, NO member ID.
      return [
        {
          id: "admin-profile",
          label: "Admin profile",
          icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
          onSelect: () => {
            closeMenu();
            router.push("/admin/profile");
          },
        },
        {
          id: "admin-security",
          label: "Account & security",
          icon: <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />,
          onSelect: () => {
            closeMenu();
            router.push("/admin/profile?tab=security");
          },
        },
        {
          id: "logout",
          label: "Log out",
          icon: <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />,
          danger: true,
          dividerBefore: true,
          onSelect: () => setConfirmLogout(true),
        },
      ];
    }

    return [
      {
        id: "profile",
        label: "My Profile",
        icon: <User className="h-4 w-4 shrink-0" aria-hidden="true" />,
        onSelect: () => {
          closeMenu();
          router.push("/profile");
        },
      },
      {
        id: "family",
        label: "My Family",
        icon: <Users className="h-4 w-4 shrink-0" aria-hidden="true" />,
        onSelect: () => {
          closeMenu();
          router.push("/my-family");
        },
      },
      {
        id: "security",
        label: "Account & security",
        icon: <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />,
        onSelect: () => {
          closeMenu();
          router.push("/profile?tab=security");
        },
      },
      {
        id: "logout",
        label: "Log out",
        icon: <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />,
        danger: true,
        dividerBefore: true,
        onSelect: () => setConfirmLogout(true),
      },
    ];
  }, [isAdmin, closeMenu, router]);

  // Close on outside click & Escape
  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        closeMenu(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  // Focus first item when opening
  React.useEffect(() => {
    if (open && !confirmLogout) {
      const id = window.setTimeout(() => itemRefs.current[0]?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [open, confirmLogout]);

  const handleMenuKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const count = items.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      itemRefs.current[(idx + 1) % count]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      itemRefs.current[(idx - 1 + count) % count]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      itemRefs.current[count - 1]?.focus();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger button: avatar only on phones, avatar + name + chevron on sm+ */}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${displayName}`}
        onClick={() => {
          if (open) closeMenu(false);
          else setOpen(true);
        }}
        className={cn(
          "inline-flex min-h-[44px] min-w-[44px] items-center justify-center sm:justify-start gap-2.5 rounded-full border border-border bg-surface p-1 sm:pl-1.5 sm:pr-3.5 text-[14px] font-semibold text-ink transition-[background-color,border-color,transform] duration-100 cursor-pointer select-none",
          "hover:bg-canvas hover:border-border-hover active:scale-[0.98]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          open && "border-primary/40 bg-tint/40"
        )}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-white"
          aria-hidden="true"
        >
          {initials}
        </span>
        <span className="hidden sm:inline truncate max-w-[140px]">
          {displayName}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "hidden sm:inline h-4 w-4 shrink-0 text-muted transition-transform duration-150",
            open && "rotate-180 text-primary"
          )}
        />
      </button>

      {/* Dropdown menu (aligned right) */}
      {open ? (
        <div
          role="menu"
          aria-label="Account options"
          className="absolute right-0 mt-2 w-[264px] rounded-2xl border border-border bg-surface p-1.5 shadow-lg z-50"
        >
          {/* Header: name, member ID and role */}
          <div className="px-3 py-2.5 border-b border-border mb-1">
            <p className="text-[15px] font-semibold text-ink truncate">
              {displayName}
            </p>
            <p className="mt-0.5 text-[13px] text-muted truncate">
              {isAdmin ? `${adminEmail} · ${roleLabel}` : `${memberCode} · ${roleLabel}`}
            </p>
          </div>

          {confirmLogout ? (
            <div className="p-3 space-y-3">
              <p className="text-[14px] font-medium text-ink leading-[1.4]">
                Log out and end your current session?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleConfirmLogout}
                  className="flex-1 min-h-[40px] rounded-[10px] bg-danger px-3 text-[14px] font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setConfirmLogout(false)}
                  className="flex-1 min-h-[40px] rounded-[10px] border border-border bg-surface px-3 text-[14px] font-semibold text-ink transition-colors hover:bg-canvas cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            items.map((item, idx) => (
              <React.Fragment key={item.id}>
                {item.dividerBefore ? (
                  <div className="my-1 border-t border-border" role="separator" />
                ) : null}
                <button
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  onClick={item.onSelect}
                  onKeyDown={(e) => handleMenuKeyDown(e, idx)}
                  className={cn(
                    "flex w-full min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors cursor-pointer",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                    item.danger
                      ? "text-danger hover:bg-danger-tint/70 font-semibold"
                      : "text-ink hover:bg-tint/70 hover:text-primary"
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              </React.Fragment>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
