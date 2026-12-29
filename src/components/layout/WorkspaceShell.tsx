"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Sidebar, type SidebarItem } from "./Sidebar";
import { SiteFooter } from "./SiteFooter";
import { BottomNav } from "./BottomNav";
import { AccountMenu } from "./AccountMenu";
import { NotificationBell } from "./NotificationBell";

interface WorkspaceShellProps {
  workspaceLabel: "Member Portal" | "Admin workspace";
  sidebarEyebrow: string;
  sidebarItems: SidebarItem[];
  userName: string;
  children: React.ReactNode;
}

export function WorkspaceShell({
  workspaceLabel,
  sidebarEyebrow,
  sidebarItems,
  userName,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const mainRef = React.useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const isAdmin = workspaceLabel === "Admin workspace";

  // Scroll only the main content pane back to top on route change
  React.useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas">
      {/* Workspace top bar (fixed at top inside 100dvh shell) */}
      <header className="z-30 flex h-[64px] shrink-0 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close sidebar" : "Open sidebar"}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-tint lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
          <BrandLogo href="/" subtitle={workspaceLabel} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin ? (
            <button
              type="button"
              aria-label="Admin security status"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-tint hover:text-primary transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-[18px] w-[18px]" />
            </button>
          ) : null}
          <NotificationBell />
          <AccountMenu fallbackName={userName} />
        </div>
      </header>

      {/* Body row: fixed sidebar + independently scrolling main */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Desktop sidebar (stays fixed below the 64px header while only main scrolls) */}
        <Sidebar
          eyebrow={sidebarEyebrow}
          items={sidebarItems}
          className="hidden lg:flex h-full"
        />

        {/* Mobile sidebar drawer */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-ink/30 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-50 flex h-full">
              <Sidebar
                eyebrow={sidebarEyebrow}
                items={sidebarItems}
                className="h-full shadow-lg"
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>
          </div>
        ) : null}

        {/* Only main content area scrolls; footer lives inside main */}
        <main
          ref={mainRef}
          className="flex flex-1 flex-col min-w-0 min-h-0 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-[1080px] flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </div>
          <SiteFooter className="pb-24 lg:pb-5" />
        </main>
      </div>

      {/* Phone-only bottom navigation matching /design/04 */}
      <BottomNav mode={isAdmin ? "admin" : "member"} />
    </div>
  );
}
