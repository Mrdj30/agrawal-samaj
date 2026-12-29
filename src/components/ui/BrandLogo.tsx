import Link from "next/link";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({ href = "/", subtitle, className }: BrandLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-3 group", className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white shadow-xs transition-colors group-hover:bg-dark-maroon">
        <Users className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="flex items-center gap-3 min-w-0">
        <span className="text-[14px] sm:text-[16px] font-bold tracking-[-0.01em] text-ink truncate">
          Akola Agrawal Samaj
        </span>
        {subtitle ? (
          <span className="hidden sm:inline-block border-l border-border pl-3 text-[14px] font-medium text-muted whitespace-nowrap">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        {content}
      </Link>
    );
  }

  return content;
}
