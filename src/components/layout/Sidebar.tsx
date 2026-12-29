"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface SidebarItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  group?: string;
  dividerBefore?: boolean;
}

interface SidebarProps {
  eyebrow: string;
  items: SidebarItem[];
  className?: string;
  onNavigate?: () => void;
}

export function Sidebar({ eyebrow, items, className, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  const mainItems = items.filter((item) => !item.dividerBefore);
  const footerItems = items.filter((item) => item.dividerBefore);

  const renderItem = (item: SidebarItem) => {
    const isActive =
      item.href === "/"
        ? pathname === "/"
        : item.href === "/admin"
        ? pathname === "/admin"
        : pathname.startsWith(item.href);

    return (
      <Link
        key={item.href + item.label}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          "flex h-[40px] min-h-[40px] items-center justify-between gap-2.5 rounded-lg px-2.5 text-[14px] transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-1 focus-visible:ring-offset-surface",
          isActive
            ? "bg-tint text-primary font-semibold"
            : "text-ink/80 font-medium hover:bg-canvas hover:text-primary"
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={cn(
              "flex h-4 w-4 shrink-0 items-center justify-center",
              isActive ? "text-primary" : "text-muted"
            )}
            aria-hidden="true"
          >
            {item.icon}
          </span>
          <span className="truncate leading-[1.2]">{item.label}</span>
        </span>
        {item.badge !== undefined && Number(item.badge) > 0 ? (
          <span className="inline-flex min-w-[22px] h-5 items-center justify-center rounded-full bg-saffron-tint px-1.5 text-[12px] font-semibold text-warning-text tabular-nums leading-none">
            {item.badge}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <aside
      className={cn(
        "flex w-[256px] shrink-0 flex-col border-r border-border bg-surface px-3 py-3",
        "overflow-y-auto no-scrollbar",
        className
      )}
    >
      <p className="px-2.5 mb-2 text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">
        {eyebrow}
      </p>
      <nav aria-label={eyebrow} className="flex flex-1 flex-col gap-0.5 min-h-0">
        {mainItems.map((item, idx) => {
          const prevGroup = idx > 0 ? mainItems[idx - 1].group : undefined;
          const showGroupHeader = Boolean(item.group && item.group !== prevGroup);

          return (
            <React.Fragment key={item.href + item.label}>
              {showGroupHeader ? (
                <p className="px-2.5 pt-2 pb-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  {item.group}
                </p>
              ) : null}
              {renderItem(item)}
            </React.Fragment>
          );
        })}

        {footerItems.length > 0 ? (
          <div className="mt-auto pt-2">
            <div className="mb-2 border-t border-border" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              {footerItems.map((item) => renderItem(item))}
            </div>
          </div>
        ) : null}
      </nav>
    </aside>
  );
}
