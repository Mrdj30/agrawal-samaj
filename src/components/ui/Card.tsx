import * as React from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Surface Card (16px radius, border #E8DFDD) ---------- */
export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface text-ink",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-1 p-6 pb-4", className)} {...props} />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "text-[18px] font-bold tracking-[-0.01em] text-ink leading-[1.2]",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-[14px] text-muted leading-[1.6]", className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6 pt-0", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center gap-3 p-6 pt-0", className)}
      {...props}
    />
  );
}

/* ---------- KPI Stat Card (Admin Overview) ---------- */
interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  highlight?: "default" | "saffron" | "tint";
  className?: string;
}

export function KpiCard({
  label,
  value,
  icon,
  highlight = "default",
  className,
}: KpiCardProps) {
  const bgMap = {
    default: "bg-surface border-border",
    saffron: "bg-saffron-tint border-warning-border",
    tint: "bg-tint border-tint-border",
  };

  return (
    <div
      className={cn(
        "rounded-2xl border p-6 flex flex-col gap-3",
        bgMap[highlight],
        className
      )}
    >
      {icon ? (
        <span className="text-primary inline-flex items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <div className="text-[32px] font-bold tracking-[-0.01em] text-ink leading-[1.2]">
        {value}
      </div>
      <div className="text-[14px] font-medium text-muted leading-[1.6]">{label}</div>
    </div>
  );
}

/* ---------- Privacy Notice Callout ---------- */
interface NoticeBannerProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  className?: string;
}

export function NoticeBanner({
  title,
  description,
  icon,
  className,
}: NoticeBannerProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-tint-border bg-tint px-4 py-3.5 text-ink",
        className
      )}
      role="note"
    >
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/70 text-primary"
        aria-hidden="true"
      >
        {icon ?? <Lock className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold text-primary leading-[1.4]">
          {title}
        </p>
        <p className="text-[14px] text-ink/80 leading-[1.6]">{description}</p>
      </div>
    </div>
  );
}

/* ---------- Section Eyebrow ---------- */
export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[14px] font-semibold uppercase tracking-normal text-primary leading-[1.4]",
        className
      )}
    >
      {children}
    </p>
  );
}
