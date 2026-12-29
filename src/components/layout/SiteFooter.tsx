import { cn } from "@/lib/utils";
import { SITE_STATIC } from "@/data/siteConstants";

interface SiteFooterProps {
  className?: string;
}

export function SiteFooter({ className }: SiteFooterProps) {
  return (
    <footer
      className={cn(
        "border-t border-border bg-surface/60 mt-auto",
        className
      )}
    >
      <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 sm:px-6 lg:px-8 py-6 text-[14px] text-muted">
        <p className="font-semibold text-ink">
          {SITE_STATIC.name}{" "}
          <span className="font-normal text-muted">· {SITE_STATIC.location}</span>
        </p>
        <p>Private member portal / Demo content</p>
      </div>
    </footer>
  );
}
